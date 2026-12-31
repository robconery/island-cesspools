import type { IslandId } from "../plan/model";

/** The only reasons a review may be left out of a rating. A low rating is not one: federal rules bar hiding reviews for being negative (16 CFR 465.7). */
export const REMOVAL_REASONS = [
  { id: "fake", label: "Not a real customer" },
  { id: "private", label: "Shares private details" },
  { id: "abusive", label: "Abusive or hateful" },
  { id: "off-topic", label: "Not about the work" },
] as const;
export type RemovalReason = (typeof REMOVAL_REASONS)[number]["id"];

export type Review = {
  id: string;
  leadId: string;
  contractorId: string;
  island: IslandId;
  rating: number;
  text: string;
  /** The name shown with it. */
  name: string;
  createdAt: Date;
};

/** The review can't be accepted. The message is written for the person using the form. */
export class InvalidReview extends Error {}

export function newReview(r: Omit<Review, "rating" | "text" | "name"> & { rating: number; text: string; name: string }): Review {
  const text = r.text.trim();
  const name = r.name.replace(/\s+/g, " ").trim();
  if (!Number.isInteger(r.rating) || r.rating < 1 || r.rating > 5) throw new InvalidReview("Choose a rating from 1 to 5.");
  if (text.length < 10) throw new InvalidReview("Tell the next homeowner a little about how it went.");
  if (text.length > 2000) throw new InvalidReview("Keep this under 2,000 characters.");
  if (!name || name.length > 60) throw new InvalidReview("Add the name to show with your review. A first name is fine.");
  return { ...r, text, name };
}
