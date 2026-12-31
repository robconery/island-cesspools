import { describe, expect, it } from "vitest";
import { contractorsFromCsv, InvalidContractor } from "../contractors/model";
import type { Lead } from "../leads/model";
import { InvalidReview, type Review } from "../reviews/model";
import { LeaveReview } from "../reviews/commands";
import type { Mail } from "../shared/ports";
import { FixedClock, RecordingLogger } from "../testing/fakes";
import { ChooseBusiness, SendMatches, SuggestMatches } from "./commands";
import { type Candidate, CannotSend, MatchNotFound, plainReading, rankMatches } from "./model";
import type { LeadMatches, RatedContractor } from "./ports";

const lead: Lead = { id: "l1", createdAt: new Date(0), name: "Kai Akana", email: "kai@example.com", phone: "808", island: "maui", need: "convert", timeline: "now", notes: "steep lot", plan: null };
const business = (id: string, over: Partial<RatedContractor> = {}): RatedContractor => ({
  id, name: id, kind: "contractor", islands: ["maui"], services: ["septic"], licenseNumber: "C-1", licenseClass: "A", licenseCheckedOn: "2027-01-01",
  phone: null, website: null, about: null, leadEmail: `${id}@example.com`, hidden: false, privateNote: "secret note", rating: null, ...over,
});
const candidate = (id: string, over: Partial<Candidate> = {}): Candidate => ({ ...business(id), introductions: 0, ...over });
const clock = new FixedClock(new Date("2027-01-02T00:00:00Z"));

function setup({ offers = [] as LeadMatches["offers"], candidates = [] as Candidate[], mailWorks = true, reviewed = false } = {}) {
  const mails: Mail[] = [], sent: string[][] = [], chosen: string[] = [], suggested: string[][] = [], reviews: Review[] = [];
  const found: LeadMatches = { lead, token: "t", offers };
  const lookup = { forLead: async () => found, forToken: async (t: string) => (t === "t" ? found : null) };
  const matches = { suggest: async (o: { contractorIds: string[] }) => void suggested.push(o.contractorIds), send: async (o: { contractorIds: string[] }) => void sent.push(o.contractorIds), choose: async (c: { contractorId: string }) => void chosen.push(c.contractorId) };
  const mailer = { send: async (m: Mail) => (mails.push(m), mailWorks) };
  const ids = { next: () => "id" };
  return {
    mails, sent, chosen, suggested, reviews,
    suggest: new SuggestMatches({ reader: { read: async () => null }, candidates: { on: async () => candidates }, lookup, matches, clock }),
    send: new SendMatches({ lookup, matches, mailer, ids, clock, siteUrl: "https://s.example", appName: "S" }),
    choose: new ChooseBusiness({ lookup, matches, mailer, clock, log: new RecordingLogger(), ownerEmail: "owner@example.com", siteUrl: "https://s.example" }),
    review: new LeaveReview({ matches: lookup, lookup: { exists: async () => reviewed }, reviews: { add: async (r) => void reviews.push(r), publish: async () => undefined, remove: async () => undefined }, ids, clock }),
  };
}
const offer = (c: RatedContractor, sentAt: Date | null = null, chosenAt: Date | null = null) => ({ contractor: c, sentAt, chosenAt });
const day = new Date(0);

describe("ranking who fits", () => {
  const reading = plainReading(lead);
  it("puts twenty good reviews ahead of a single perfect one", () => {
    const ranked = rankMatches([candidate("one", { rating: { average: 5, count: 1 } }), candidate("many", { rating: { average: 4.7, count: 20 } })], reading);
    expect(ranked[0]?.id).toBe("many");
  });
  it("puts the right service ahead of a better rating", () => {
    const ranked = rankMatches([candidate("pumper", { services: ["pumping"], rating: { average: 5, count: 50 } }), candidate("installer")], reading);
    expect(ranked[0]?.id).toBe("installer");
  });
  it("gives unrated businesses turns", () => {
    const ranked = rankMatches([candidate("a", { introductions: 3 }), candidate("b")], reading);
    expect(ranked[0]?.id).toBe("b");
  });
  it("suggests only engineers when an engineer is asked for", () => {
    expect(rankMatches([candidate("a"), candidate("b", { kind: "engineer" })], plainReading({ need: "engineer" })).map((c) => c.id)).toEqual(["b"]);
  });
});

describe("matching a new request", () => {
  it("emails nobody", async () => {
    const s = setup({ candidates: [candidate("a")] });
    await s.suggest.execute({ leadId: "l1" });
    expect(s.mails).toHaveLength(0);
  });
  it("skips a business that was already suggested", async () => {
    const s = setup({ candidates: [candidate("a"), candidate("b")], offers: [offer(business("a"))] });
    await s.suggest.execute({ leadId: "l1" });
    expect(s.suggested).toEqual([["b"]]);
  });
});

describe("sending matches", () => {
  it("goes to the homeowner only", async () => {
    const s = setup({ offers: [offer(business("a"))] });
    await s.send.execute({ leadId: "l1", contractorIds: ["a"] });
    expect(s.mails.map((m) => m.to)).toEqual(["kai@example.com"]);
  });
  it("keeps the owner's private note out of the email", async () => {
    const s = setup({ offers: [offer(business("a"))] });
    await s.send.execute({ leadId: "l1", contractorIds: ["a"] });
    expect(JSON.stringify(s.mails)).not.toContain("secret note");
  });
  it("refuses a business whose license nobody has checked", async () => {
    const s = setup({ offers: [offer(business("a", { licenseCheckedOn: null }))] });
    await expect(s.send.execute({ leadId: "l1", contractorIds: ["a"] })).rejects.toBeInstanceOf(CannotSend);
  });
  it("marks nothing as sent when the email fails", async () => {
    const s = setup({ offers: [offer(business("a"))], mailWorks: false });
    await s.send.execute({ leadId: "l1", contractorIds: ["a"] }).catch(() => undefined);
    expect(s.sent).toHaveLength(0);
  });
});

describe("choosing a business", () => {
  it("introduces that business and tells the owner", async () => {
    const s = setup({ offers: [offer(business("a"), day), offer(business("b"), day)] });
    await s.choose.execute({ token: "t", contractorId: "a" });
    expect(s.mails.map((m) => m.to)).toEqual(["a@example.com", "owner@example.com"]);
  });
  it("sends nothing the second time", async () => {
    const s = setup({ offers: [offer(business("a"), day, day)] });
    await s.choose.execute({ token: "t", contractorId: "a" });
    expect(s.mails).toHaveLength(0);
  });
  it("refuses a business that was suggested but never sent", async () => {
    await expect(setup({ offers: [offer(business("a"))] }).choose.execute({ token: "t", contractorId: "a" })).rejects.toBeInstanceOf(MatchNotFound);
  });
});

describe("leaving a review", () => {
  const input = { token: "t", contractorId: "a", rating: 2, text: "Left the yard a mess.", name: "Kai" };
  it("is refused without an introduction", async () => {
    await expect(setup({ offers: [offer(business("a"), day)] }).review.execute(input)).rejects.toBeInstanceOf(MatchNotFound);
  });
  it("is refused a second time", async () => {
    await expect(setup({ offers: [offer(business("a"), day, day)], reviewed: true }).review.execute(input)).rejects.toBeInstanceOf(InvalidReview);
  });
});

describe("importing a spreadsheet", () => {
  it("reads quoted commas", () => {
    expect(contractorsFromCsv('name,kind,islands\n"Smith, Inc.",contractor,maui;oahu\n', "2027-01-01")[0]?.name).toBe("Smith, Inc.");
  });
  it("names the row at fault", () => {
    expect(() => contractorsFromCsv("name,kind,islands\nA,contractor,mars\n", "2027-01-01")).toThrow(new InvalidContractor("Row 2: Choose at least one island."));
  });
});
