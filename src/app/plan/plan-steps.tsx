"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { type Answers, incomeLines, ISLANDS, type IslandId, toParams } from "@/core/plan/model";
import { money } from "../lib/format";

type Draft = Partial<Omit<Answers, "priority">> & { priority?: Answers["priority"]; people: number };
type Choice<T> = { value: T; label: string; hint?: string };

const YES_NO: Choice<boolean>[] = [{ value: true, label: "Yes" }, { value: false, label: "No" }];
const PRIORITY: Choice<Answers["priority"]>[] = [
  { value: 1, label: "Priority 1", hint: "The highest risk to water and reefs" },
  { value: 2, label: "Priority 2", hint: "Medium risk" },
  { value: 3, label: "Priority 3", hint: "Lower risk" },
  { value: null, label: "I don't know", hint: "Your plan will show how to find out" },
];
const SITE: Choice<Answers["site"]>[] = [
  { value: "easy", label: "Flat, with deep soil", hint: "And room for a truck to reach the yard" },
  { value: "hard", label: "Rocky, steep, small or near the shore", hint: "Lava rock and tight lots cost more to dig" },
  { value: "unsure", label: "I'm not sure", hint: "We'll use the full range" },
];
const TIMING: Choice<Answers["timing"]>[] = [
  { value: "now", label: "As soon as possible" },
  { value: "year", label: "Within a year" },
  { value: "few-years", label: "In the next few years" },
  { value: "exploring", label: "I'm just looking for now" },
];
const TOTAL = 10;

export function PlanSteps({ initialIsland }: { initialIsland: IslandId | null }) {
  const router = useRouter();
  const [leaving, startLeaving] = useTransition();
  const [draft, setDraft] = useState<Draft>({ people: 2, bedrooms: 3, ...(initialIsland ? { island: initialIsland } : {}) });
  const [step, setStep] = useState(initialIsland ? 1 : 0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // The phone's own back gesture steps back through the questions.
  useEffect(() => {
    const first = initialIsland ? 1 : 0;
    const onPop = (e: PopStateEvent) => {
      const s: unknown = e.state?.planStep;
      setStep(typeof s === "number" ? s : first);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [initialIsland]);

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function next(change: Partial<Draft>) {
    const d = { ...draft, ...change };
    setDraft(d);
    moved.current = true;
    if (step < TOTAL - 1) {
      window.history.pushState({ ...window.history.state, planStep: step + 1 }, "");
      setStep(step + 1);
      return;
    }
    const answers: Answers = {
      island: d.island ?? "hawaii",
      priority: d.priority ?? null,
      bedrooms: d.bedrooms ?? 3,
      site: d.site ?? "unsure",
      shared: d.shared ?? false,
      renovating: d.renovating ?? false,
      failing: d.failing ?? false,
      livesThere: d.livesThere ?? false,
      tier: d.tier ?? "unknown",
      timing: d.timing ?? "exploring",
    };
    startLeaving(() => router.push(`/plan/result?${toParams(answers)}`));
  }
  function back() {
    moved.current = true;
    if (typeof window.history.state?.planStep === "number") window.history.back();
    else setStep(Math.max(0, step - 1));
  }

  const title = (text: string) => <h1 ref={heading} tabIndex={-1} className="title outline-none">{text}</h1>;
  const lines = incomeLines(draft.island ?? "hawaii", draft.people);

  const screens = [
    <>
      {title("Which island is the house on?")}
      <Choices name="island" value={draft.island} onPick={(island) => next({ island })} two options={ISLANDS.map((i) => ({ value: i.id, label: i.name }))} />
    </>,
    <>
      {title("Do you know its priority level?")}
      <Hint>The University of Hawaiʻi ranks cesspool areas by risk. It affects which loans are open to you. <a className="link" href="https://seagrant.soest.hawaii.edu/cesspools-tool/" target="_blank" rel="noreferrer">Look it up on the map</a></Hint>
      <Choices name="priority" value={draft.priority} onPick={(priority) => next({ priority })} options={PRIORITY} />
    </>,
    <>
      {title("How many bedrooms?")}
      <Hint>Count every bedroom on the property, including an ʻohana unit. State rules size the system by bedrooms.</Hint>
      <Counter label="bedrooms" value={draft.bedrooms ?? 3} max={10} onChange={(bedrooms) => setDraft({ ...draft, bedrooms })} />
      <Next onClick={() => next({})} />
    </>,
    <>
      {title("Does more than one home use this cesspool?")}
      <Hint>Count an ʻohana unit, a rented cottage or a duplex. Different rules apply when homes share one.</Hint>
      <Choices name="shared" value={draft.shared} onPick={(shared) => next({ shared })} options={YES_NO} two />
    </>,
    <>
      {title("What is the ground like?")}
      <Choices name="site" value={draft.site} onPick={(site) => next({ site })} options={SITE} />
    </>,
    <>
      {title("Are you adding a bedroom, bathroom or kitchen?")}
      <Hint>A change like this can mean replacing the cesspool now, not in 2050.</Hint>
      <Choices name="renovating" value={draft.renovating} onPick={(renovating) => next({ renovating })} options={YES_NO} two />
    </>,
    <>
      {title("Has it spilled more than once, or been pumped more than twice in a year?")}
      <Hint>Slow drains across the whole house, or wet ground and smells in the yard, are also signs of trouble.</Hint>
      <Choices name="failing" value={draft.failing} onPick={(failing) => next({ failing })} options={YES_NO} two />
    </>,
    <>
      {title("Do you own the house and live in it?")}
      <Hint>The state loan is only for owners who live there.</Hint>
      <Choices name="lives" value={draft.livesThere} onPick={(livesThere) => next({ livesThere })} options={YES_NO} two />
    </>,
    <>
      {title("What does your household earn in a year?")}
      <Hint>This decides the loan rate and the money off. We don&apos;t save it unless you send us a request.</Hint>
      <p className="mt-6 font-semibold">People in the household</p>
      <Counter label="people" value={draft.people} max={8} onChange={(people) => setDraft({ ...draft, people })} />
      <Choices
        name="income"
        value={draft.tier}
        onPick={(tier) => next({ tier })}
        options={[
          { value: "low", label: `Under ${money(lines.low)}` },
          { value: "moderate", label: `${money(lines.low)} to ${money(lines.moderate)}` },
          { value: "higher", label: `${money(lines.moderate)} or more` },
          { value: "unknown", label: "Skip this" },
        ]}
      />
    </>,
    <>
      {title("When would you like it done?")}
      <Choices name="timing" value={draft.timing} onPick={(timing) => next({ timing })} options={TIMING} />
    </>,
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-2xl flex-1 flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8">
      <div className="flex items-center gap-4 pt-3 sm:pt-10">
        <button type="button" onClick={back} disabled={step === 0} className="-ml-3 grid size-12 shrink-0 place-items-center rounded-full hover:bg-sunk disabled:invisible" aria-label="Back to the last question">
          <svg viewBox="0 0 24 24" className="size-6" aria-hidden><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div role="progressbar" aria-label="Questions" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1} className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
          <div className="h-full origin-left rounded-full bg-accent transition-transform duration-300" style={{ transform: `scaleX(${(step + 1) / TOTAL})` }} />
        </div>
        <p className="text-base text-ink-2 tabular-nums">{step + 1} of {TOTAL}</p>
      </div>
      <div key={step} className="step-in pt-8 pb-10 sm:pt-12" aria-busy={leaving}>
        {screens[step]}
        {leaving && <p role="status" className="mt-6 text-ink-2">Working out your plan.</p>}
      </div>
    </div>
  );
}

const Hint = ({ children }: { children: React.ReactNode }) => <p className="mt-3 text-lg text-ink-2">{children}</p>;

const Next = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="btn-primary mt-8 w-full sm:w-auto sm:px-10">Next</button>
);

function Choices<T extends string | number | boolean | null>({ name, options, value, onPick, two }: { name: string; options: Choice<T>[]; value: T | undefined; onPick: (v: T) => void; two?: boolean }) {
  return (
    <ul className={`mt-8 grid gap-3 ${two ? "grid-cols-2" : ""}`} data-question={name}>
      {options.map((o) => (
        <li key={String(o.value)}>
          <button
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onPick(o.value)}
            className="flex min-h-16 w-full flex-col justify-center rounded-2xl border border-line-2 bg-card px-5 py-3.5 text-left transition-[background-color,transform] duration-150 hover:bg-lagoon active:scale-[0.98] aria-pressed:border-accent aria-pressed:bg-lagoon"
          >
            <span className="text-lg leading-snug font-semibold">{o.label}</span>
            {o.hint && <span className="text-base text-ink-2">{o.hint}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Counter({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (n: number) => void }) {
  const button = "grid size-14 place-items-center rounded-full border border-line-2 bg-card text-2xl font-semibold hover:bg-lagoon active:scale-95 disabled:opacity-40";
  return (
    <div className="mt-6 flex items-center gap-5">
      <button type="button" className={button} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={`Fewer ${label}`}>−</button>
      <output aria-live="polite" aria-label={label} className="w-14 text-center font-display text-5xl font-semibold tabular-nums">{value}</output>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`More ${label}`}>+</button>
      {value === max && <span className="text-base text-ink-2">or more</span>}
    </div>
  );
}
