import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Blossom, RatingLine } from "@/components/rating";
import { serviceLabel } from "@/core/contractors/model";
import type { MatchView } from "@/core/matching/queries";
import { islandById } from "@/core/plan/model";
import { day } from "@/app/lib/format";
import { wire } from "@/wiring";
import { chooseAction, reviewAction } from "./actions";

export const metadata: Metadata = { title: "Your matches", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function MatchPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const view = await wire().matchPage.forToken(token);
  if (!view) notFound();
  const n = view.offers.length;
  return (
    <main id="main" className="flex-1">
      <section className="bg-lagoon">
        <div className="wrap py-12 sm:py-16">
          <h1 className="display max-w-[18ch]">{n === 1 ? "One match" : `${n} matches`} on {islandById(view.island).name}</h1>
          <p className="mt-5 max-w-2xl text-lg sm:text-xl">Aloha {view.firstName}. Nobody gets your details until you choose them here. You can choose more than one, and two quotes are better than one.</p>
        </div>
      </section>
      <ul className="wrap py-4 sm:py-8">
        {view.offers.map((o) => <Offer key={o.business.id} offer={o} token={token} firstName={view.firstName} />)}
      </ul>
      <p className="wrap pb-16 text-base text-ink-2">A business may pay us for an introduction. That doesn&apos;t change who we suggest or the order. Reviews come only from homeowners we introduced.</p>
    </main>
  );
}

function Offer({ offer: { business: b, chosen, reviewed }, token, firstName }: { offer: MatchView["offers"][number]; token: string; firstName: string }) {
  const ids = <><input type="hidden" name="token" value={token} /><input type="hidden" name="contractor" value={b.id} /></>;
  return (
    <li className="grid gap-6 border-b border-line py-9 last:border-b-0 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
      <div>
        <h2 className="title">{b.name}</h2>
        <RatingLine rating={b.rating} className="mt-3" />
        {b.about && <p className="mt-4 max-w-prose">{b.about}</p>}
        {b.services.length > 0 && <p className="mt-4 text-ink-2">{b.services.map(serviceLabel).join(", ")}</p>}
        <p className="mt-4 inline-block rounded-2xl bg-sunk px-4 py-2.5 text-base">
          License <strong className="tabular-nums">{b.licenseNumber}</strong>, class {b.licenseClass}
          {b.licenseCheckedOn && <span className="block text-ink-2">Checked with the state {day(b.licenseCheckedOn)}</span>}
        </p>
        {b.website && <p className="mt-3"><a href={b.website} target="_blank" rel="noreferrer nofollow" className="link inline-flex min-h-11 items-center">Visit their website</a></p>}
      </div>
      <div className="self-start">
        {!chosen && (
          <ActionForm action={chooseAction} submit="Introduce me" busy="Making the introduction" className="rounded-3xl bg-coral-soft p-6 sm:p-7">
            {ids}
            <p className="mb-5">We&apos;ll send {b.name} your name, contact details, request and plan.</p>
          </ActionForm>
        )}
        {chosen && (
          <div className="rounded-3xl bg-sunk p-6 sm:p-7">
            <p className="subtitle">You&apos;ve been introduced</p>
            <p className="mt-2 text-ink-2">They have your details and should be in touch.{b.phone && <> You can also call <a className="link" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>{b.phone}</a>.</>}</p>
            {reviewed ? <p className="mt-4 font-semibold text-good">Mahalo for your review.</p> : (
              <details className="group mt-3">
                <summary className="link inline-flex min-h-11 cursor-pointer items-center">Review {b.name}</summary>
                <ActionForm action={reviewAction} submit="Send my review" busy="Sending your review" className="mt-3 grid gap-5">
                  {ids}
                  <fieldset>
                    <legend className="font-semibold">Your rating</legend>
                    <div className="mt-1.5 grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5].map((r) => (
                        <label key={r} className="grid min-h-16 cursor-pointer place-items-center content-center rounded-xl border border-line-2 bg-card font-semibold tabular-nums has-checked:border-accent has-checked:bg-lagoon has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                          <input type="radio" name="rating" value={r} required className="sr-only" />
                          <Blossom fill="#e98b73" />{r}
                          <span className="sr-only">{r === 1 ? " out of 5, poor" : r === 5 ? " out of 5, excellent" : " out of 5"}</span>
                        </label>
                      ))}
                    </div>
                    <p className="mt-1.5 flex justify-between text-base text-ink-2" aria-hidden><span>Poor</span><span>Excellent</span></p>
                  </fieldset>
                  <label className="font-semibold">How did it go?<textarea name="text" rows={4} required minLength={10} maxLength={2000} className="field mt-1.5 py-3 font-normal" /></label>
                  <label className="font-semibold">Name to show<input name="name" required maxLength={60} defaultValue={firstName} className="field mt-1.5 font-normal" /></label>
                </ActionForm>
              </details>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
