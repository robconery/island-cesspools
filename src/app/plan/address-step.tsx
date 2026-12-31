"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import type { CesspoolMatch, LookupResult } from "@/core/lookup/queries";
import type { IslandId, Priority } from "@/core/plan/model";

const parcel = (tmk: string) => (tmk.length === 9 ? `${tmk[0]}-${tmk[1]}-${tmk[2]}-${tmk.slice(3, 6)}-${tmk.slice(6)}` : tmk);
const distance = (m: number) => (m === 0 ? "This parcel" : m < 1 ? "At this address" : `About ${Math.max(10, Math.round((m * 3.281) / 10) * 10)} feet away`);
const MAP = "https://seagrant.soest.hawaii.edu/cesspools-tool/";

/** Finds the cesspool on the state's map. A level can be picked by hand instead, and nobody has to answer. */
export function AddressStep({ island, lookUp, onDone }: { island: IslandId; lookUp: (address: string, island: IslandId) => Promise<LookupResult>; onDone: (p: Priority | null) => void }) {
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const answer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) answer.current?.focus();
  }, [result]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (address.trim().length < 3) return;
    setBusy(true);
    try {
      setResult(await lookUp(address, island));
    } catch {
      setResult({ status: "unavailable" });
    } finally {
      setBusy(false);
    }
  }

  if (island === "lanai") {
    return (
      <>
        <p className="mt-3 text-lg text-ink-2">No public cesspool map covers Lānaʻi. The Wastewater Branch can check your parcel at (808) 586-4400. Your plan works without it.</p>
        <button type="button" onClick={() => onDone(null)} className="btn-primary mt-8 w-full sm:w-auto sm:px-10">Next</button>
      </>
    );
  }

  return (
    <>
      <p className="mt-3 text-lg text-ink-2">We check the state&apos;s cesspool map for the area&apos;s priority level, which affects the loans open to you. We don&apos;t keep the address.</p>
      <form onSubmit={submit} className="mt-7">
        <label htmlFor="address" className="font-semibold">Street address or parcel number (TMK)</label>
        <div className="mt-1.5 flex gap-3 max-sm:flex-col">
          <input id="address" value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" enterKeyHint="search" maxLength={200} className="field" />
          <button type="submit" disabled={busy} className="btn-primary shrink-0">{busy ? "Looking" : "Find it"}</button>
        </div>
      </form>

      <div ref={answer} tabIndex={-1} className="outline-none" aria-live="polite">
        {result && !busy && <Answer result={result} island={island} onDone={onDone} />}
      </div>

      <button type="button" onClick={() => onDone(null)} className="btn-secondary mt-8 w-full sm:w-auto">Skip this</button>
      <details className="mt-5">
        <summary className="link inline-flex min-h-11 cursor-pointer items-center">I know my priority level</summary>
        <div className="mt-2 grid grid-cols-3 gap-3">
          {([1, 2, 3] as const).map((p) => (
            <button key={p} type="button" onClick={() => onDone(p)} className="min-h-14 rounded-2xl border border-line-2 bg-card text-lg font-semibold hover:bg-lagoon active:scale-[0.98]">Priority {p}</button>
          ))}
        </div>
        <a className="link mt-2 inline-flex min-h-11 items-center text-base" href={MAP} target="_blank" rel="noreferrer">See the University of Hawaiʻi map</a>
      </details>
    </>
  );
}

function Answer({ result, island, onDone }: { result: LookupResult; island: IslandId; onDone: (p: Priority | null) => void }) {
  if (result.status === "unavailable") return <Note>The state&apos;s map isn&apos;t answering right now. You can skip this and still get your plan.</Note>;
  if (result.status === "not-found") return <Note>We couldn&apos;t find that on this island. Try the parcel number from your property tax bill, such as 2-5-3-001-001, or skip this.</Note>;
  if (result.matches.length === 0) return <Note>We found {result.addressLabel}, but no cesspool is mapped there. The map isn&apos;t complete, so you may still have one. No sewer charge on your water bill is a good sign that you do.</Note>;
  return (
    <div className="mt-7">
      <h2 className="subtitle">Which one is yours?</h2>
      <p className="mt-1 text-base text-ink-2">{result.addressLabel}. These are mapped nearby, and some may belong to neighbors. {island === "molokai" ? "Molokaʻi records date from 2010 and have no priority level." : "The level is for the whole area."}</p>
      <ul className="mt-4 grid gap-3">
        {result.matches.map((m: CesspoolMatch) => (
          <li key={m.tmk}>
            <button type="button" onClick={() => onDone(m.priority)} className="flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl border border-line-2 bg-card px-5 py-3.5 text-left hover:bg-lagoon active:scale-[0.98]">
              <span>
                <span className="block text-lg leading-snug font-semibold tabular-nums">{parcel(m.tmk)}</span>
                <span className="block text-base text-ink-2">{distance(m.distanceMeters)}</span>
              </span>
              {m.priority && <span className="shrink-0 rounded-full bg-plumeria px-3 py-1 text-base font-semibold">Priority {m.priority}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Note = ({ children }: { children: React.ReactNode }) => <p className="mt-6 rounded-2xl bg-plumeria/50 p-4">{children}</p>;
