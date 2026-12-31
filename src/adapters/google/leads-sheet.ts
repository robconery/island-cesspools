import type { LeadSheet } from "../../core/leads/ports";

/**
 * Adds a row through the Apps Script web app in docs/google/leads-sheet.gs.
 * Google answers errors with a 200 and a web page, so only `{"ok":true}` counts.
 */
export class AppsScriptLeadSheet implements LeadSheet {
  constructor(
    private readonly url: string,
    // Wrapped because Workers refuses a bare `fetch` called as a method.
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  async add(row: readonly string[]): Promise<boolean> {
    try {
      const res = await this.fetcher(this.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ row }),
        signal: AbortSignal.timeout(12_000),
      });
      const body: unknown = await res.json();
      return res.ok && typeof body === "object" && body !== null && "ok" in body && body.ok === true;
    } catch (err) {
      // The address is a secret, so only the kind of failure is logged.
      console.error(`[leads] The Google Sheet did not take a row (${err instanceof Error ? err.name : "unknown"})`);
      return false;
    }
  }
}
