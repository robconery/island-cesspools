import type { CesspoolLookup, LookupResult } from "../../core/lookup/queries";

/** Stands in until the state map lookup is connected. The plan then asks for the island and priority instead. */
export class UnavailableLookup implements CesspoolLookup {
  async near(): Promise<LookupResult> {
    return { status: "unavailable" };
  }
}
