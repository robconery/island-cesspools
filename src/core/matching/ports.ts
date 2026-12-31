import type { Contractor, Rating } from "../contractors/model";
import type { Lead } from "../leads/model";
import type { IslandId } from "../plan/model";
import type { Candidate, Reading, RequestFacts } from "./model";

/** Reads a request in plain language. Null when it is switched off or could not answer. */
export interface RequestReader {
  read(facts: RequestFacts): Promise<Reading | null>;
}

/** Every business on one island whose license has been checked. */
export interface MatchCandidates {
  on(island: IslandId): Promise<Candidate[]>;
}

export type RatedContractor = Contractor & { rating: Rating | null };
export type LeadMatches = { lead: Lead; token: string | null; offers: { contractor: RatedContractor; sentAt: Date | null; chosenAt: Date | null }[] };

export interface MatchLookup {
  forLead(leadId: string): Promise<LeadMatches | null>;
  forToken(token: string): Promise<LeadMatches | null>;
}

export interface MatchWriter {
  suggest(o: { leadId: string; contractorIds: string[]; summary: string | null; at: Date }): Promise<void>;
  send(o: { leadId: string; token: string; contractorIds: string[]; at: Date }): Promise<void>;
  choose(c: { leadId: string; contractorId: string; at: Date }): Promise<void>;
}
