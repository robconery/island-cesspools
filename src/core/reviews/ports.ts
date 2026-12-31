import type { RemovalReason, Review } from "./model";

export interface ReviewWriter {
  add(review: Review): Promise<void>;
  publish(id: string): Promise<void>;
  remove(id: string, reason: RemovalReason): Promise<void>;
}

export interface ReviewLookup {
  exists(leadId: string, contractorId: string): Promise<boolean>;
}
