import type { Contractor, Rating } from "./model";

export type DeskContractor = Contractor & { rating: Rating | null; introductions: number };

/** The owner's private list: everyone, checked or not. Nothing on the public site reads it. */
export interface ContractorDesk {
  everyone(): Promise<DeskContractor[]>;
  one(id: string): Promise<DeskContractor | null>;
}
