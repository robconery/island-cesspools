import Link from "next/link";
import { DEADLINE, estimateCost, hawaiiDay, ISLANDS, loanByPeriod, schedule } from "@/core/plan/model";
import { Shore } from "@/components/shore";
import { wire } from "@/wiring";
import { GUIDES } from "./guides/list";
import { day, money, moneyRange } from "./lib/format";

const ISLAND_FACTS: Record<(typeof ISLANDS)[number]["id"], string> = {
  hawaii: "About 49,000 cesspools, more than any other island.",
  maui: "Over 12,000 cesspools. The state loan is the main help open now.",
  oahu: "City loans and aid, up to $50,000 in total, for some Priority 1 homes.",
  kauai: "The county's $20,000 grants closed on October 23, 2026.",
  molokai: "Part of Maui County. The state map here dates from 2010.",
  lanai: "No public cesspool map covers it, but the 2050 law does.",
};

export default function Home() {
  const today = hawaiiDay(wire().now());
  const cost = estimateCost({ bedrooms: 3, site: "unsure" });
  const plan = schedule(today, "now");
  const periods = loanByPeriod(40000, "low");
  const top = periods[0]?.subsidy ?? 1;

  return (
    <main id="main">
      <section className="relative flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden lg:min-h-[max(calc(100svh-4rem),calc(44.5vw+200px))]">
        <div className="wrap relative z-1 pt-8 pb-6 sm:pt-14 lg:pt-16">
          <h1 className="display max-w-[15ch] sm:max-w-[18ch]">Cesspool conversion in Hawaiʻi, planned for your house</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2 sm:text-xl">
            Every cesspool has to go before {day(DEADLINE)}. Answer ten quick questions and get your price range, the loans you may qualify for and dates for your calendar.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/plan" className="btn-primary w-full sm:w-auto">Make my plan</Link>
            <p className="w-full text-center text-base text-ink-2 sm:w-auto sm:text-left">Free, and no email needed.</p>
          </div>
        </div>
        <Shore className="mt-auto h-[46svh] min-h-72 w-full lg:absolute lg:inset-x-0 lg:bottom-0 lg:aspect-[1440/640] lg:h-auto" />
      </section>

      <section className="bg-ink py-20 text-white sm:py-28">
        <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="title">A plan you can take to a contractor</h2>
            <p className="mt-4 max-w-lg text-lg text-lagoon">You get a cost range with its sources, a schedule worked out from the state&apos;s own averages, and a private link to share with your family.</p>
            <ul className="mt-8 grid gap-4 text-lg">
              {["What the work is likely to cost, part by part", "Which loans and subsidies to look at first", "When to hire, dig and finish", "Whether you can simply wait"].map((t) => (
                <li key={t} className="flex gap-3">
                  <svg viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0" aria-hidden><circle cx="12" cy="12" r="12" fill="#f8dc92" /><path d="m7 12.5 3.5 3.500L17 9" fill="none" stroke="#12394a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-paper p-6 text-ink sm:p-9">
            <p className="font-semibold text-ink-2">Three bedrooms, starting today</p>
            <p className="mt-2 font-display text-[2rem] leading-tight font-semibold tracking-tight tabular-nums sm:text-[2.75rem]">{moneyRange(cost.total)}</p>
            <ol className="mt-7 border-l-2 border-lagoon-2">
              {plan.steps.map((s) => (
                <li key={s.id} className="relative pb-5 pl-6">
                  <span className="absolute top-1.5 -left-[7px] size-3 rounded-full bg-accent" aria-hidden />
                  <p className="font-semibold">{s.title}</p>
                  <p className="text-base text-ink-2">{day(s.start)}</p>
                </li>
              ))}
              <li className="relative pl-6">
                <span className="absolute top-1.5 -left-[7px] size-3 rounded-full bg-[#e98b73]" aria-hidden />
                <p className="font-semibold">Approval to use it</p>
                <p className="text-base text-ink-2">{day(plan.finish)}</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
          <div>
            <h2 className="title">State help shrinks every five years</h2>
            <p className="mt-4 text-lg text-ink-2">On a $40,000 project, a low-income household approved by 2030 can get {money(top)} off and borrow the rest at 1%. By 2046 it is {money(periods.at(-1)?.subsidy ?? 0)} off and 6%. Each round has limited money.</p>
            <Link href="/guides/loans-and-grants" className="link mt-5 inline-flex min-h-11 items-center">See every loan and grant</Link>
          </div>
          <table className="w-full border-separate border-spacing-y-3 text-left tabular-nums">
            <caption className="sr-only">Subsidy and loan rate for a low-income household on a $40,000 project, by year of approval</caption>
            <thead className="text-base text-ink-2">
              <tr><th scope="col" className="font-semibold">Approved</th><th scope="col" className="font-semibold">Money off</th><th scope="col" className="text-right font-semibold">Loan rate</th></tr>
            </thead>
            <tbody>
              {periods.map((p, i) => (
                <tr key={p.from}>
                  <th scope="row" className="w-24 pr-3 text-base font-semibold whitespace-nowrap sm:w-32">{p.from}<span className="max-sm:sr-only"> to {p.to}</span></th>
                  <td>
                    <div className={`flex h-12 items-center rounded-r-xl px-3 font-semibold ${i === 0 ? "bg-accent text-white" : "bg-lagoon-2"}`} style={{ width: `${(p.subsidy / top) * 100}%` }}>{money(p.subsidy)}</div>
                  </td>
                  <td className="w-20 text-right font-semibold">{Math.round(p.rate * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-lagoon py-20 sm:py-28">
        <div className="wrap">
          <h2 className="title">Start with your island</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ISLANDS.map((i) => (
              <li key={i.id}>
                <Link href={`/plan?island=${i.id}`} className="group flex h-full items-start justify-between gap-4 rounded-3xl bg-paper p-6 transition-transform hover:-translate-y-0.5">
                  <span>
                    <span className="subtitle block">{i.name}</span>
                    <span className="mt-1.5 block text-base text-ink-2">{ISLAND_FACTS[i.id]}</span>
                  </span>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-20 sm:py-28">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div>
            <h2 className="title">Guides, with every source shown</h2>
            <p className="mt-4 text-lg text-ink-2">Written from state law, county reports and the agencies that run the programs. Each page says when we last checked it.</p>
          </div>
          <ul>
            {GUIDES.map((g) => (
              <li key={g.slug} className="border-b border-line first:border-t">
                <Link href={`/guides/${g.slug}`} className="group flex items-center justify-between gap-5 py-6">
                  <span>
                    <span className="subtitle block group-hover:text-accent">{g.short}</span>
                    <span className="mt-1 block text-base text-ink-2">{g.description}</span>
                  </span>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-coral-soft py-20 sm:py-24">
        <div className="wrap flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div>
            <h2 className="title max-w-xl">Need a contractor or an engineer?</h2>
            <p className="mt-4 max-w-xl text-lg text-ink-2">Tell us what you need and when. We look for someone licensed on your island, and ask before sharing your details.</p>
          </div>
          <Link href="/request" className="btn-secondary w-full shrink-0 sm:w-auto">Find a contractor</Link>
        </div>
      </section>
    </main>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" className="mt-1 size-6 shrink-0 text-accent transition-transform group-hover:translate-x-1" aria-hidden>
      <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
