import type { Contractor } from "./model";

export interface ContractorWriter {
  put(contractor: Contractor): Promise<void>;
}

export interface ContractorLookup {
  withId(id: string): Promise<Contractor | null>;
}
