import { MatchNotFound } from "../matching/model";
import type { MatchLookup } from "../matching/ports";
import type { Clock, IdGen } from "../shared/ports";
import { InvalidReview, newReview, REMOVAL_REASONS } from "./model";
import type { ReviewLookup, ReviewWriter } from "./ports";

/** Takes a review from a homeowner we introduced to that business, and from nobody else. */
export class LeaveReview {
  constructor(private readonly d: { matches: MatchLookup; lookup: ReviewLookup; reviews: ReviewWriter; ids: IdGen; clock: Clock }) {}

  async execute(input: { token: string; contractorId: string; rating: number; text: string; name: string }): Promise<string> {
    const found = await this.d.matches.forToken(input.token);
    if (!found?.offers.some((o) => o.contractor.id === input.contractorId && o.chosenAt)) throw new MatchNotFound();
    const review = newReview({ id: this.d.ids.next(), leadId: found.lead.id, contractorId: input.contractorId, island: found.lead.island, rating: input.rating, text: input.text, name: input.name, createdAt: this.d.clock.now() });
    if (await this.d.lookup.exists(found.lead.id, input.contractorId)) throw new InvalidReview("You've already reviewed this business. Mahalo.");
    await this.d.reviews.add(review);
    return review.id;
  }
}

/** Counts a review towards a rating, or leaves it out for one of the allowed reasons. */
export class DecideReview {
  constructor(private readonly d: { reviews: ReviewWriter }) {}

  async execute(input: { id: string; removeFor: string | null }): Promise<void> {
    if (input.removeFor === null) return this.d.reviews.publish(input.id);
    const reason = REMOVAL_REASONS.find((r) => r.id === input.removeFor)?.id;
    if (!reason) throw new InvalidReview("Choose a reason to leave this review out.");
    await this.d.reviews.remove(input.id, reason);
  }
}
