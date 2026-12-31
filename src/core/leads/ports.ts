import type { Lead } from "./model";

export interface LeadWriter {
  add(lead: Lead): Promise<void>;
}

/** How many requests one address has sent since a time. */
export interface LeadCount {
  since(email: string, from: Date): Promise<number>;
}
