import type { IslandId, Priority } from "../plan/model";

/** One mapped cesspool near an address. */
export type CesspoolMatch = {
  /** Parcel number (Tax Map Key), as the state publishes it. */
  tmk: string;
  island: IslandId;
  /** University of Hawaii prioritization level, or null when its area is unranked. */
  priority: Priority | null;
  distanceMeters: number;
};

/** `unavailable` means the map service could not answer, which is different from finding nothing. */
export type LookupResult =
  | { status: "found"; addressLabel: string; matches: CesspoolMatch[] }
  | { status: "not-found" }
  | { status: "unavailable" };

/** Mapped cesspools near a street address, nearest first. Never stores or logs the address. */
export interface CesspoolLookup {
  near(address: string, island: IslandId): Promise<LookupResult>;
}
