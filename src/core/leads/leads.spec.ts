import { describe, expect, it } from "vitest";
import type { Mail } from "../shared/ports";
import { FixedClock, RecordingLogger } from "../testing/fakes";
import { RequestContractor } from "./commands";
import { InvalidLead, type Lead, type LeadInput, TooManyRequests } from "./model";

const input = (over: Partial<LeadInput> = {}): LeadInput => ({
  name: "Kai", email: "Kai@Example.com", phone: "", island: "maui", need: "convert", timeline: "now", notes: "<b>hi</b>", plan: null, consent: true, ...over,
});

function setup({ sent = 0, mailWorks = true } = {}) {
  const saved: Lead[] = [];
  const mails: Mail[] = [];
  const command = new RequestContractor({
    leads: { add: async (l) => void saved.push(l) },
    count: { since: async () => sent },
    mailer: { send: async (m) => (mails.push(m), mailWorks) },
    ids: { next: () => "lead-1" },
    clock: new FixedClock(new Date("2027-01-01T00:00:00Z")),
    log: new RecordingLogger(),
    ownerEmail: "owner@example.com",
    siteUrl: "https://site.example",
    appName: "Island Cesspools",
  });
  return { saved, mails, command };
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
});
