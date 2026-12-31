import type { Review } from "./model";

export type DeskReview = Review & { business: string };

/** Reviews waiting for the owner to look at them, oldest first. */
export interface ReviewDesk {
  waiting(): Promise<DeskReview[]>;
}
