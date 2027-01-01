import { describe, expect, it } from "vitest";
import type { Mail } from "../shared/ports";
import { FixedClock, RecordingLogger } from "../testing/fakes";
import { RequestContractor } from "./commands";
import { InvalidLead, type Lead, type LeadInput, MAX_MAILED_PER_DAY, TooManyRequests } from "./model";

const input = (over: Partial<LeadInput> = {}): LeadInput => ({
  name: "Kai", email: "Kai@Example.com", phone: "", island: "maui", need: "convert", timeline: "now", notes: "<b>hi</b>", plan: null, consent: true, ...over,
});

function setup({ sent = 0, everyone = 0, mailWorks = true, sheetWorks = true } = {}) {
  const rows: (readonly string[])[] = [];
  const saved: Lead[] = [];
  const mails: Mail[] = [];
  const command = new RequestContractor({
    leads: { add: async (l) => void saved.push(l) },
    count: { since: async () => sent, fromEveryoneSince: async () => everyone },
    sheet: { add: async (r) => (rows.push(r), sheetWorks) },
    mailer: { send: async (m) => (mails.push(m), mailWorks) },
    ids: { next: () => "lead-1" },
    clock: new FixedClock(new Date("2027-01-01T00:00:00Z")),
    log: new RecordingLogger(),
    ownerEmail: "owner@example.com",
    siteUrl: "https://site.example",
    appName: "Island Cesspools",
  });
  return { saved, mails, rows, command };
}

describe("asking for a contractor", () => {
  describe("given a complete request", () => {
    it("emails the owner first", async () => {
      const s = setup();
      await s.command.execute(input());
      expect(s.mails[0]?.to).toBe("owner@example.com");
    });
    it("confirms to the homeowner", async () => {
      const s = setup();
      await s.command.execute(input());
      expect(s.mails[1]?.to).toBe("kai@example.com");
    });
    it("escapes what they typed in the owner's email", async () => {
      const s = setup();
      await s.command.execute(input());
      expect(s.mails[0]?.html).not.toContain("<b>");
    });
  });
  describe("given a request sent at 2 pm Hawaii time", () => {
    it("adds a row to the sheet, dated in Hawaii", async () => {
      const s = setup();
      await s.command.execute(input());
      expect(s.rows[0]?.slice(0, 3)).toEqual(["2026-12-31 14:00", "Kai", "kai@example.com"]);
    });
  });
  describe("given the Google Sheet is down", () => {
    it("still keeps the request", async () => {
      const s = setup({ sheetWorks: false });
      await s.command.execute(input());
      expect(s.saved).toHaveLength(1);
    });
  });
  describe("given email is down", () => {
    it("still keeps the request", async () => {
      const s = setup({ mailWorks: false });
      await s.command.execute(input());
      expect(s.saved).toHaveLength(1);
    });
  });
  describe("given no permission to share details", () => {
    it("is refused", async () => expect(setup().command.execute(input({ consent: false }))).rejects.toBeInstanceOf(InvalidLead));
  });
  describe("given three requests already today", () => {
    it("is refused", async () => expect(setup({ sent: 3 }).command.execute(input())).rejects.toBeInstanceOf(TooManyRequests));
  });
  describe("given a plan link that has been tampered with", () => {
    it("drops the plan", async () => {
      const s = setup();
      await s.command.execute(input({ plan: "island=mars" }));
      expect(s.saved[0]?.plan).toBeNull();
    });
  });
  describe("given a plan link with a message hidden in it", () => {
    const plan = "island=maui&bedrooms=3&site=easy&income=low&when=now&x=\n\nYour account is locked. Visit https://evil.example";
    it("keeps the message out of the homeowner's email", async () => {
      const s = setup();
      await s.command.execute(input({ plan }));
      expect(s.mails[1]?.text).not.toContain("evil.example");
    });
    it("keeps the real answers", async () => {
      const s = setup();
      await s.command.execute(input({ plan }));
      expect(s.saved[0]?.plan).toContain("island=maui&priority=unknown&bedrooms=3");
    });
  });
  describe("given an email address a million characters long", () => {
    it("is refused without hanging", async () => {
      const started = performance.now();
      await setup().command.execute(input({ email: `a@${".".repeat(1_000_000)}@` })).catch(() => {});
      expect(performance.now() - started).toBeLessThan(1000);
    });
  });
  describe("given the day's email limit has just been reached", () => {
    const flooded = async (everyone: number) => {
      const s = setup({ everyone });
      await s.command.execute(input());
      return s;
    };
    it("still keeps the request", async () => expect((await flooded(MAX_MAILED_PER_DAY)).saved).toHaveLength(1));
    it("still adds it to the sheet", async () => expect((await flooded(MAX_MAILED_PER_DAY)).rows).toHaveLength(1));
    it("emails only the owner, to say emails are paused", async () => expect((await flooded(MAX_MAILED_PER_DAY)).mails.map((m) => [m.to, m.subject])).toEqual([["owner@example.com", "Request emails are paused"]]));
    it("sends nothing for the requests after that", async () => expect((await flooded(MAX_MAILED_PER_DAY + 1)).mails).toHaveLength(0));
  });
});
