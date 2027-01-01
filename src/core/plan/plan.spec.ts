import { describe, expect, it } from "vitest";
import { type Answers, calendarFile, estimateCost, fromParams, hawaiiDay, incomeLines, loanByPeriod, loanFit, monthlyPayment, planEvents, schedule, toParams, urgency } from "./model";

const answers = (over: Partial<Answers> = {}): Answers => ({
  island: "hawaii", priority: 1, bedrooms: 3, site: "unsure", shared: false, renovating: false, failing: false, livesThere: true, tier: "low", timing: "now", ...over,
});

describe("estimating the cost", () => {
  describe("given a house with six bedrooms", () => {
    it("plans for two systems, because one may serve five at most", () => expect(estimateCost({ bedrooms: 6, site: "unsure" }).systems).toBe(2));
  });
  describe("given any house", () => {
    it("has parts that add up to the low total", () => {
      const c = estimateCost({ bedrooms: 3, site: "hard" });
      expect(c.parts.reduce((n, p) => n + p.range.low, 0)).toBe(c.total.low);
    });
    it("has parts that add up to the high total", () => {
      const c = estimateCost({ bedrooms: 3, site: "hard" });
      expect(c.parts.reduce((n, p) => n + p.range.high, 0)).toBe(c.total.high);
    });
  });
});

describe("the state loan", () => {
  describe("given a $40,000 project and a low-income household approved by 2030", () => {
    it("takes $20,000 off, as the state's own example does", () => expect(loanByPeriod(40000, "low")[0]?.subsidy).toBe(20000));
  });
  describe("given a $30,000 project and a low-income household approved by 2030", () => {
    it("caps the subsidy at half the cost", () => expect(loanByPeriod(30000, "low")[0]?.subsidy).toBe(15000));
  });
  describe("given $20,000 at 1% over 25 years", () => {
    it("costs about $75 a month", () => expect(Math.round(monthlyPayment(20000, 0.01, 25))).toBe(75));
  });
  describe("given a Priority 3 cesspool", () => {
    it("is not open now", () => expect(loanFit(answers({ priority: 3 }))).toBe("not-now"));
  });
  describe("given a conversion that is part of a renovation", () => {
    it("is not open now", () => expect(loanFit(answers({ renovating: true }))).toBe("not-now"));
  });
  describe("given a higher income", () => {
    it("points to phase 2", () => expect(loanFit(answers({ tier: "higher" }))).toBe("phase-2"));
  });
  describe("given a family of four on Molokai", () => {
    it("uses Maui County's income lines", () => expect(incomeLines("molokai", 4)).toEqual({ low: 118400, moderate: 207200 }));
  });
});

describe("how urgent it is", () => {
  it("given a cesspool two homes share, says now", () => expect(urgency(answers({ shared: true })).level).toBe("now"));
  it("given a failing cesspool, says now", () => expect(urgency(answers({ failing: true })).level).toBe("now"));
  it("given Priority 3 and no trigger, says it can wait", () => expect(urgency(answers({ priority: 3 })).level).toBe("can-wait"));
});

describe("the schedule", () => {
  it("given a start today, finishes 310 days later", () => expect(schedule("2027-01-01", "now").finish).toBe("2027-11-07"));
  it("given early morning UTC, uses the day it still is in Hawaii", () => expect(hawaiiDay(new Date("2027-01-01T05:00:00Z"))).toBe("2026-12-31"));
});

describe("a plan link", () => {
  it("given any answers, reads back the same answers", () => expect(fromParams(Object.fromEntries(new URLSearchParams(toParams(answers()))))).toEqual(answers()));
  it("given bedrooms that make no sense, is refused", () => expect(fromParams({ ...Object.fromEntries(new URLSearchParams(toParams(answers()))), bedrooms: "900" })).toBeNull());
});

describe("the calendar file", () => {
  const file = calendarFile(planEvents("2027-01-01", answers()), new Date("2027-01-01T20:00:00Z"), "Island Cesspools");
  it("keeps every line within 75 bytes", () => expect(Math.max(...file.split("\r\n").map((l) => new TextEncoder().encode(l).length))).toBeLessThanOrEqual(75));
  it("holds one event for each date", () => expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(6));
});
