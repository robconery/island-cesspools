import { ActionForm } from "@/components/action-form";
import { RatingLine } from "@/components/rating";
import { hawaiiDay, islandById } from "@/core/plan/model";
import { REMOVAL_REASONS } from "@/core/reviews/model";
import { day } from "@/app/lib/format";
import { requireOwner } from "@/app/lib/session";
import { wire } from "@/wiring";
import { decideReviewAction } from "../actions";

export default async function ReviewsPage() {
  await requireOwner();
  const reviews = await wire().reviewDesk.waiting();
  return (
    <>
      <h1 className="title">{reviews.length ? `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"} to read` : "No reviews waiting"}</h1>
      <p className="mt-3 max-w-prose text-ink-2">A review counts towards a rating once you approve it. You can leave one out for the reasons listed, but not for being negative. Federal rules don&apos;t allow that.</p>
      <ul className="mt-6">
        {reviews.map((r) => (
          <li key={r.id} className="grid gap-6 border-t border-line py-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="subtitle">{r.business}</h2>
              <RatingLine rating={{ average: r.rating, count: 1 }} className="mt-2" />
              <p className="mt-4 whitespace-pre-line break-words">{r.text}</p>
              <p className="mt-3 text-base text-ink-2">{r.name}, {islandById(r.island).name}, {day(hawaiiDay(r.createdAt), "short")}</p>
            </div>
            <div className="grid content-start gap-5">
              <ActionForm action={decideReviewAction} submit="Approve" busy="Saving"><input type="hidden" name="review" value={r.id} /></ActionForm>
              <ActionForm action={decideReviewAction} submit="Leave it out" busy="Saving" button="btn-secondary">
                <input type="hidden" name="review" value={r.id} />
                <label className="mb-4 block font-semibold">Reason<select name="removeFor" required defaultValue="" className="field mt-1.5 font-normal"><option value="" disabled>Choose one</option>{REMOVAL_REASONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
              </ActionForm>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
