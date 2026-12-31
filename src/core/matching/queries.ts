import type { Rating, RatedListing } from "../contractors/model";
import type { Lead } from "../leads/model";
import type { IslandId } from "../plan/model";

/** What a homeowner sees when they open the private link in their email. */
export type MatchView = {
  firstName: string;
  island: IslandId;
  offers: { business: RatedListing; chosen: boolean; reviewed: boolean }[];
};

export interface MatchPage {
  forToken(token: string): Promise<MatchView | null>;
}

export type DeskRequest = Lead & { summary: string | null; offers: { contractorId: string; name: string; rating: Rating | null; sent: boolean; chosen: boolean; reviewed: boolean }[] };

/** The owner's list of requests, newest first. */
export interface RequestDesk {
  recent(): Promise<DeskRequest[]>;
}
