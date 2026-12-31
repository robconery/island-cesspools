import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { canBeOffered, KINDS } from "@/core/contractors/model";
import { ratingText } from "@/core/matching/model";
import { islandById, ISLANDS } from "@/core/plan/model";
import { day } from "@/app/lib/format";
import { requireOwner } from "@/app/lib/session";
import { wire } from "@/wiring";
import { importAction } from "../actions";

export default async function ContractorsPage({ searchParams }: { searchParams: Promise<{ island?: string }> }) {
  await requireOwner();
  const { island } = await searchParams;
  const here = ISLANDS.find((i) => i.id === island) ?? null;
  const all = await wire().contractorDesk.everyone();
  const shown = here ? all.filter((c) => c.islands.includes(here.id)) : all;
  const ready = shown.filter(canBeOffered).length;
  const chip = "flex min-h-11 items-center rounded-full border border-line-2 px-4 text-base font-semibold whitespace-nowrap hover:bg-sunk aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-white";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="title">{ready} of {shown.length} ready to match</h1>
        <Link href="/desk/contractors/new" className="btn-primary max-sm:w-full">Add a business</Link>
      </div>
      <p className="mt-3 max-w-prose text-ink-2">Only you can see this list. A business is matched with homeowners once you&apos;ve checked its license with the state.</p>
      <nav aria-label="Island" className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href="/desk/contractors" aria-current={!here} className={chip}>All islands</Link>
        {ISLANDS.map((i) => <Link key={i.id} href={`/desk/contractors?island=${i.id}`} aria-current={here?.id === i.id} className={chip}>{i.short}</Link>)}
      </nav>
      {KINDS.map((k) => {
        const rows = shown.filter((c) => c.kind === k.id);
        return rows.length > 0 && (
          <section key={k.id} className="mt-10" aria-labelledby={k.id}>
            <h2 id={k.id} className="subtitle">{k.many}</h2>
            <ul className="mt-3">
              {rows.map((c) => (
                <li key={c.id} className="border-b border-line first:border-t">
                  <Link href={`/desk/contractors/${c.id}`} className="grid gap-x-8 gap-y-1 py-5 hover:text-accent sm:grid-cols-[1.3fr_1fr_1fr]">
                    <span><span className="block font-semibold">{c.name}</span><span className="block text-base text-ink-2">{c.islands.map((i) => islandById(i).short).join(", ")}</span></span>
                    <span className="text-base">{ratingText(c.rating)}<span className="block text-ink-2">{c.introductions} {c.introductions === 1 ? "introduction" : "introductions"}</span></span>
                    <span className={`text-base ${canBeOffered(c) ? "text-good" : "text-warn"}`}>
                      {c.hidden ? "Taken out of matching" : c.licenseCheckedOn ? `License checked ${day(c.licenseCheckedOn, "short")}` : c.licenseNumber ? "License needs checking" : "No license number yet"}
                      {c.licenseNumber && <span className="block text-ink-2 tabular-nums">{c.licenseNumber}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section className="mt-12 rounded-3xl bg-sunk p-6 sm:p-8" aria-labelledby="import">
        <h2 id="import" className="subtitle">Import a spreadsheet</h2>
        <ActionForm action={importAction} submit="Import" busy="Importing" button="btn-secondary" className="mt-3">
          <label className="block text-ink-2">Choose a CSV file. Every license comes in unchecked.<input type="file" name="file" accept=".csv,text/csv" required className="mt-3 mb-5 block w-full text-base file:mr-4 file:min-h-11 file:rounded-full file:border-0 file:bg-card file:px-5 file:font-semibold file:text-ink" /></label>
        </ActionForm>
      </section>
    </>
  );
}
