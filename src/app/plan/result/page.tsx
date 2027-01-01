import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { type Answers, DEADLINE, estimateCost, FACTS_CHECKED, fromParams, googleCalendarUrl, hawaiiDay, islandById, LOAN_PHASE_2, loanByPeriod, loanFit, planEvents, schedule, toParams, urgency } from "@/core/plan/model";
import { LeadForm } from "@/components/lead-form";
import { wire } from "@/wiring";
import { day, money, moneyRange, percent } from "../../lib/format";
import { KeepPlan } from "./keep-plan";

export const metadata: Metadata = { title: "Your cesspool plan", robots: { index: false } };

const HGIA = "https://gems.hawaii.gov/cclp/";
const MAP = "https://seagrant.soest.hawaii.edu/cesspools-tool/";

function verdict(a: Answers): { title: string; text: string } {
  const u = urgency(a);
  if (u.reasons.includes("shared")) return { title: "Act now. A shared cesspool is already banned.", text: "Federal law has banned cesspools that serve more than one home since April 5, 2005. That can include a house with an ʻohana unit. Ask an engineer to confirm, and read about EPA's self-disclosure option, which can reduce a penalty." };
  if (u.reasons.includes("failing")) return { title: "Start now. Your cesspool may already need replacing.", text: "State rules can require an upgrade after more than one spill or more than two pumpings in 12 months. Call an engineer before it gets worse." };
  if (u.reasons.includes("renovating")) return { title: "Sort out the cesspool before you build.", text: "Adding bedrooms, a bathroom or a kitchen can trigger an upgrade. Ask about it before you apply for a building permit." };
  if (u.reasons.includes("loan")) return { title: "You have until 2050, but the best help ends in 2030.", text: "The state loan has its lowest rates and largest subsidies for projects approved by the end of 2030." };
  if (u.level === "soon") return { title: "You have until 2050. It's worth starting to plan.", text: "Your area ranks among the higher-risk ones, and those have been first in line for help and for proposed earlier deadlines." };
  if (loanFit(a) === "need-more") return { title: "You have until 2050. Check for state help first.", text: "Nothing you told us forces an early upgrade. But you may qualify for the state loan, and its best terms end in 2030. Your priority level and income decide it." };
  return { title: "You can wait.", text: `Nothing you told us forces an early upgrade. The law gives you until ${day(DEADLINE)}. Check back when the rules or the loans change.` };
}

export default async function ResultPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const a = fromParams(await searchParams);
  if (!a) redirect("/plan");

  const { now, siteUrl } = wire();
  const today = hawaiiDay(now());
  const link = toParams(a);
  const v = verdict(a);
  const cost = estimateCost(a);
  const { steps, finish } = schedule(today, a.timing);
  const events = planEvents(today, a);
  const fit = loanFit(a);
  const island = islandById(a.island);
  const typical = 40000 * cost.systems;
  const tier = a.tier === "unknown" ? null : a.tier;
  const periods = tier ? loanByPeriod(typical, tier) : null;
  const helped = tier && tier !== "higher" && (fit === "phase-1" || fit === "need-more")
    ? { low: cost.total.low - (loanByPeriod(cost.total.low, tier)[0]?.subsidy ?? 0), high: cost.total.high - (loanByPeriod(cost.total.high, tier)[0]?.subsidy ?? 0) }
    : null;

  return (
    <main id="main">
      <section className="bg-lagoon">
        <div className="wrap py-12 sm:py-20">
          <p className="font-semibold text-ink-2">{island.name}, {a.bedrooms} {a.bedrooms === 1 ? "bedroom" : "bedrooms"}{a.priority ? `, Priority ${a.priority}` : ""}</p>
          <h1 className="display mt-3 max-w-[20ch]">{v.title}</h1>
          <p className="mt-5 max-w-2xl text-lg sm:text-xl">{v.text}</p>
          {a.shared && <a className="link mt-3 inline-flex min-h-11 items-center text-lg" href="https://www.epa.gov/uic/r9-lcc-ban" target="_blank" rel="noreferrer">Read EPA&apos;s page on shared cesspools</a>}
          <KeepPlan url={`${siteUrl}/plan/result?${link}`} calendarHref={`/plan/calendar?${link}`} />
        </div>
      </section>

      <section className="wrap py-14 sm:py-20" aria-labelledby="cost">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 id="cost" className="title">What it may cost</h2>
            <p className="mt-6 font-display text-[2.25rem] leading-none font-semibold tracking-tight tabular-nums sm:text-[3.25rem]">{moneyRange(cost.total)}</p>
            <p className="mt-4 text-lg text-ink-2">An estimate from published Hawaiʻi prices, before any help. A site visit is the only way to get a real price.</p>
            {cost.systems > 1 && <p className="mt-4 rounded-2xl bg-plumeria/50 p-4">One system can serve five bedrooms at most, so this covers {cost.systems} systems. An engineer may find a cheaper design.</p>}
            {helped && (
              <div className="mt-6 rounded-3xl bg-sunk p-6">
                <p className="text-ink-2">If you qualify for the state subsidy</p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums sm:text-3xl">{moneyRange(helped)}</p>
              </div>
            )}
          </div>
          <div>
            <dl>
              {cost.parts.map((p) => (
                <div key={p.label} className="border-b border-line py-5 first:border-t">
                  <dt className="font-semibold">{p.label}</dt>
                  <dd className="mt-0.5 text-lg text-ink-2 tabular-nums">{moneyRange(p.range)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-base text-ink-2">
              {a.site === "hard" ? "Rock, slopes and tight lots push the price toward the top. The engineer may ask for an aerobic unit, which also needs a service contract. " : ""}
              Based on the <a className="link" href="https://records.hawaiicounty.gov/WebLink/1/edoc/152993/Hawaii%20Island%20Cesspool%20Conversion%20Task%20Force%202025%20Report.pdf">2025 county task force report</a> and one licensed Oʻahu contractor&apos;s published prices. How the range shifts with your lot is our estimate. <Link className="link" href="/guides/cost">How costs work</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-sunk py-14 sm:py-20" aria-labelledby="help">
        <div className="wrap">
          <h2 id="help" className="title">Loans and money off</h2>
          <div className="mt-4 max-w-2xl text-lg text-ink-2">
            {fit === "phase-1" && <p>You may qualify for the state loan now. It also asks for a rural area, a credit score of 600 or more, and property taxes paid up to date. The first round has money for only about 40 to 50 homes statewide, so apply early. Homesteads on Hawaiian Home Lands are not included yet.</p>}
            {fit === "phase-2" && <p>{today < LOAN_PHASE_2 ? `The state loan opens to higher incomes on ${day(LOAN_PHASE_2)}, if money is left.` : "The state loan is open to higher incomes while money is left."} There is no subsidy at this level, and the income limit is $400,000.</p>}
            {fit === "need-more" && <p>You may qualify for the state loan. It covers rural Priority 1 and 2 cesspools, and the terms depend on income. {(a.island === "molokai" || a.island === "lanai") && a.priority === null && `${island.name} has no priority ranking, so ask the program how it treats your area. `}{a.priority === null && a.island !== "molokai" && a.island !== "lanai" && <a className="link" href={MAP} target="_blank" rel="noreferrer">Find your priority level</a>}</p>}
            {fit === "not-now" && <p>{a.livesThere && a.renovating ? "For now the state loan covers stand-alone cesspool conversions only, not ones that are part of a renovation or a new unit. Ask the program before you combine the two." : a.livesThere ? "The state loan covers Priority 1 and 2 cesspools for now, so yours is not included yet." : "The state loan is only for owners who live in the house, so it doesn't fit this one."}</p>}
          </div>

          {periods && fit !== "not-now" && (
            <div className="mt-8 rounded-3xl bg-card p-5 sm:p-8">
              <h3 className="subtitle">What waiting costs, on a {money(typical)} project</h3>
              <table className="mt-4 w-full text-left tabular-nums">
                <thead className="text-base text-ink-2">
                  <tr><th scope="col" className="py-2 font-semibold">Approved</th><th scope="col" className="py-2 font-semibold">Money off</th><th scope="col" className="py-2 font-semibold">Rate</th><th scope="col" className="py-2 text-right font-semibold">A month</th></tr>
                </thead>
                <tbody>
                  {periods.map((p, i) => (
                    <tr key={p.from} className={`border-t border-line ${i === 0 ? "font-semibold text-accent" : ""}`}>
                      <th scope="row" className="py-3.5 font-semibold whitespace-nowrap">{p.from}<span className="max-sm:hidden"> to {p.to}</span></th>
                      <td className="py-3.5">{p.subsidy ? money(p.subsidy) : "None"}</td>
                      <td className="py-3.5">{percent(p.rate)}</td>
                      <td className="py-3.5 text-right">{money(p.monthly)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 text-base text-ink-2">Years are when the loan is approved. Payments are our math from the published rates, over {tier === "higher" ? 15 : 25} years, at today&apos;s prices.{tier === "higher" ? "" : " Households under 120% of the area median can instead pay only interest for 15 years, then owe the full balance."}</p>
            </div>
          )}

          <ul className="mt-6 grid gap-3 text-lg">
            {island.county === "honolulu" && a.priority !== 2 && a.priority !== 3 && <li className="rounded-3xl bg-card p-5 sm:px-8">Honolulu has its own loans and aid for Priority 1 homes with a household income under $100,000, up to $50,000 in total. The home does not have to be in a rural area.</li>}
            {island.county === "kauai" && <li className="rounded-3xl bg-card p-5 sm:px-8">Kauaʻi County&apos;s $20,000 grants closed on October 23, 2026. Call (808) 241-4444 to ask about the next round.</li>}
            {island.county === "hawaii" && <li className="rounded-3xl bg-card p-5 sm:px-8">Hawaiʻi County has a home improvement loan of $2,500 to $50,000 at 3%, due in full after 15 years. You can&apos;t combine it with the state loan.</li>}
            {island.county === "maui" && <li className="rounded-3xl bg-card p-5 sm:px-8">We found no open Maui County cesspool grant.{a.island === "maui" ? "" : ` The state loan asks for a priority ranking, and ${island.name} has none, so call the program at (808) 587-3868 before you count on it.`}</li>}
          </ul>
          <a className="link mt-6 inline-flex min-h-11 items-center text-lg" href={HGIA} target="_blank" rel="noreferrer">Read the official loan terms</a>
        </div>
      </section>

      <section className="wrap py-14 sm:py-20" aria-labelledby="dates">
        <h2 id="dates" className="title">Your dates</h2>
        <p className="mt-4 max-w-2xl text-lg text-ink-2">From the first call to the state&apos;s approval letter takes about ten months. {a.timing === "now" ? "This starts today." : `This starts on ${day(steps[0]?.start ?? today)}, to match your answer.`}</p>
        <ol className="mt-9 border-l-2 border-lagoon-2 lg:max-w-3xl">
          {steps.map((s) => {
            const event = events.find((e) => e.id === s.id);
            return (
              <li key={s.id} className="relative pb-9 pl-7">
                <span className="absolute top-2 -left-[9px] size-4 rounded-full border-4 border-paper bg-accent" aria-hidden />
                <p className="font-semibold text-accent">{day(s.start)}</p>
                <h3 className="subtitle mt-0.5">{s.title}</h3>
                <p className="mt-1 text-ink-2">{s.detail}{s.basis === "ours" ? ` We allow ${s.days} days.` : ""}</p>
                {event && <a className="link no-print mt-1 inline-flex min-h-11 items-center text-base" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">Add to Google Calendar<span className="sr-only">: {s.title}</span></a>}
              </li>
            );
          })}
          <li className="relative pl-7">
            <span className="absolute top-2 -left-[9px] size-4 rounded-full border-4 border-paper bg-[#e98b73]" aria-hidden />
            <p className="font-semibold text-accent">{day(finish)}</p>
            <h3 className="subtitle mt-0.5">Approval to use the new system</h3>
            <p className="mt-1 text-ink-2">Your engineer sends the final report, and the state issues the letter. Keep it with the deed.</p>
          </li>
        </ol>
        <p className="mt-8 max-w-2xl text-base text-ink-2">The review and construction times are <a className="link" href="https://health.hawaii.gov/wastewater/home/general-info-and-faq/">state averages, not promises</a>. Facts checked {day(FACTS_CHECKED)}.</p>
      </section>

      <section id="request" className="no-print bg-coral-soft py-14 sm:py-20" aria-labelledby="ask">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div>
            <h2 id="ask" className="title">Find a contractor or engineer</h2>
            <p className="mt-4 text-lg text-ink-2">Send us this plan and we&apos;ll look for someone licensed who works on {island.name}. We ask you before we share your details.</p>
          </div>
          <LeadForm plan={link} island={a.island} timeline={a.timing} need={a.failing ? "failing" : ""} />
        </div>
      </section>
    </main>
  );
}
