import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { NEEDS, TIMELINES } from "@/core/leads/model";
import { ratingText } from "@/core/matching/model";
import type { DeskRequest } from "@/core/matching/queries";
import { hawaiiDay, islandById } from "@/core/plan/model";
import { wire } from "@/wiring";
import { day } from "../lib/format";
import { requireOwner } from "../lib/session";
import { askForReviewAction, findMatchesAction, sendMatchesAction } from "./actions";

export default async function DeskPage() {
  await requireOwner();
  const requests = await wire().requestDesk.recent();
  const waiting = requests.filter((r) => !r.offers.some((o) => o.sent)).length;
  return (
    <>
      <h1 className="title">{requests.length === 0 ? "No requests yet" : waiting ? `${waiting} ${waiting === 1 ? "request needs" : "requests need"} a match` : "Everyone has their matches"}</h1>
      {requests.length === 0 && <p className="mt-3 max-w-prose text-lg text-ink-2">Each homeowner who asks for a contractor shows up here, with the businesses on your list that fit. Meanwhile, <Link href="/desk/contractors" className="link">check licenses on your list</Link>.</p>}
      <ul className="mt-6">{requests.map((r) => <Request key={r.id} r={r} />)}</ul>
    </>
  );
}

function Request({ r }: { r: DeskRequest }) {
  const open = r.offers.filter((o) => !o.sent);
  const sent = r.offers.filter((o) => o.sent);
  const hidden = <input type="hidden" name="lead" value={r.id} />;
  return (
    <li className="grid gap-6 border-t border-line py-8 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="subtitle">{r.name}, {islandById(r.island).name}</h2>
        <p className="mt-1 text-base text-ink-2">{NEEDS.find((n) => n.id === r.need)?.label}. {TIMELINES.find((t) => t.id === r.timeline)?.label}. Sent {day(hawaiiDay(r.createdAt), "short")}.</p>
        {r.summary && <p className="mt-4 rounded-2xl bg-sunk p-4"><span className="block text-base text-ink-2">AI summary</span>{r.summary}</p>}
        {r.notes && <p className="mt-4 whitespace-pre-line break-words">{r.notes}</p>}
        <p className="mt-3 flex flex-wrap gap-x-6">
          <a className="link inline-flex min-h-11 items-center break-all" href={`mailto:${r.email}`}>{r.email}</a>
          {r.phone && <a className="link inline-flex min-h-11 items-center" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a>}
          {r.plan && <Link className="link inline-flex min-h-11 items-center" href={`/plan/result?${r.plan}`}>See their plan</Link>}
        </p>
      </div>
      <div>
        {open.length > 0 && (
          <ActionForm action={sendMatchesAction} submit={`Email these to ${r.name.split(" ")[0]}`} busy="Sending" className="rounded-3xl bg-coral-soft p-6">
            {hidden}
            <fieldset className="mb-5">
              <legend className="font-semibold">Best fits, in order</legend>
              {open.map((o) => (
                <label key={o.contractorId} className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-coral py-2 last:border-b-0">
                  <input type="checkbox" name="contractor" value={o.contractorId} defaultChecked className="size-6 shrink-0 accent-accent" />
                  <span><span className="block font-semibold">{o.name}</span><span className="block text-base text-ink-2">{ratingText(o.rating)}</span></span>
                </label>
              ))}
            </fieldset>
          </ActionForm>
        )}
        {sent.length > 0 && (
          <ul className={open.length ? "mt-6" : ""}>
            {sent.map((o) => (
              <li key={o.contractorId} className="border-b border-line py-4 first:pt-0 last:border-b-0">
                <p className="font-semibold">{o.name}</p>
                <p className="text-base text-ink-2">{o.reviewed ? "Introduced and reviewed" : o.chosen ? "Introduced" : "Sent, not chosen yet"}</p>
                {o.chosen && !o.reviewed && <ActionForm action={askForReviewAction} submit="Ask for a review" busy="Sending" button="btn-secondary" className="mt-3">{hidden}<input type="hidden" name="contractor" value={o.contractorId} /></ActionForm>}
              </li>
            ))}
          </ul>
        )}
        {open.length === 0 && (
          <div className={sent.length ? "mt-4" : ""}>
            {!sent.length && <p className="mb-4 text-ink-2">Nobody on your list fits yet. Only businesses with a checked license on {islandById(r.island).name} count.</p>}
            <ActionForm action={findMatchesAction} submit="Look again" busy="Looking" button="btn-secondary">{hidden}</ActionForm>
          </div>
        )}
      </div>
    </li>
  );
}
