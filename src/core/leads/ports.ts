import type { Lead } from "./model";

export interface LeadWriter {
  add(lead: Lead): Promise<void>;
}

/** The owner's spreadsheet of requests. Answers false when the row was not added. */
export interface LeadSheet {
  add(row: readonly string[]): Promise<boolean>;
}

/** How many requests have arrived since a time. */
export interface LeadCount {
  since(email: string, from: Date): Promise<number>;
  fromEveryoneSince(from: Date): Promise<number>;
}
