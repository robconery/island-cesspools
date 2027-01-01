// The rules behind "your cesspool plan". Every number here has a source in docs/facts.md.
// Change a number there and here together, and update FACTS_CHECKED.

export const FACTS_CHECKED = "2027-01-01";
export const DEADLINE = "2050-01-01";
export const LOAN_PHASE_2 = "2027-04-02";

export const ISLANDS = [
  { id: "hawaii", name: "Hawaiʻi Island", short: "Big Island", county: "hawaii" },
  { id: "maui", name: "Maui", short: "Maui", county: "maui" },
  { id: "oahu", name: "Oʻahu", short: "Oʻahu", county: "honolulu" },
  { id: "kauai", name: "Kauaʻi", short: "Kauaʻi", county: "kauai" },
  { id: "molokai", name: "Molokaʻi", short: "Molokaʻi", county: "maui" },
  { id: "lanai", name: "Lānaʻi", short: "Lānaʻi", county: "maui" },
] as const;
export type IslandId = (typeof ISLANDS)[number]["id"];
export type CountyId = (typeof ISLANDS)[number]["county"];
export type Priority = 1 | 2 | 3;

export const SITES = ["easy", "unsure", "hard"] as const;
export type Site = (typeof SITES)[number];
export const TIERS = ["low", "moderate", "higher", "unknown"] as const;
export type Tier = (typeof TIERS)[number];
export const TIMINGS = ["now", "year", "few-years", "exploring"] as const;
export type Timing = (typeof TIMINGS)[number];

export type Answers = {
  island: IslandId;
  priority: Priority | null;
  bedrooms: number;
  site: Site;
  /** More than one home uses it. Federal law has banned those cesspools since April 5, 2005. */
  shared: boolean;
  /** Adding a bedroom, bathroom or kitchen. */
  renovating: boolean;
  /** Spilling more than once or pumping more than twice in 12 months, or other failure. */
  failing: boolean;
  livesThere: boolean;
  tier: Tier;
  timing: Timing;
};

export type Range = { low: number; high: number };

export const islandById = (id: IslandId) => ISLANDS.find((i) => i.id === id) ?? ISLANDS[0];

// ---------- Answers to and from a link ----------

const oneOf = <T extends string>(all: readonly T[], v: string | undefined): T | null => all.find((x) => x === v) ?? null;

/** The answers as link parameters. An address is never one of them. */
export function toParams(a: Answers): string {
  return new URLSearchParams({
    island: a.island,
    priority: a.priority ? String(a.priority) : "unknown",
    bedrooms: String(a.bedrooms),
    site: a.site,
    shared: a.shared ? "yes" : "no",
    renovating: a.renovating ? "yes" : "no",
    failing: a.failing ? "yes" : "no",
    lives: a.livesThere ? "yes" : "no",
    income: a.tier,
    when: a.timing,
  }).toString();
}

/** Reads a plan link. Null when it is not a complete, valid set of answers. */
export function fromParams(q: Record<string, string | string[] | undefined>): Answers | null {
  const s = (k: string) => (typeof q[k] === "string" ? q[k] : undefined);
  const island = oneOf(ISLANDS.map((i) => i.id), s("island"));
  const site = oneOf(SITES, s("site"));
  const tier = oneOf(TIERS, s("income"));
  const timing = oneOf(TIMINGS, s("when"));
  const bedrooms = Number(s("bedrooms"));
  if (!island || !site || !tier || !timing || !Number.isInteger(bedrooms) || bedrooms < 1 || bedrooms > 10) return null;
  const p = Number(s("priority"));
  return {
    island,
    priority: p === 1 || p === 2 || p === 3 ? p : null,
    bedrooms,
    site,
    shared: s("shared") === "yes",
    renovating: s("renovating") === "yes",
    failing: s("failing") === "yes",
    livesThere: s("lives") === "yes",
    tier,
    timing,
  };
}

// ---------- Cost ----------

const ENGINEERING: Range = { low: 3500, high: 5500 };
const PERMITS: Range = { low: 500, high: 1500 };
/** Whole-project ranges for one system. The split by site is our own reading of the published ranges. */
const ONE_SYSTEM: Record<Site, Range> = {
  easy: { low: 32000, high: 45000 },
  unsure: { low: 32000, high: 62000 },
  hard: { low: 40000, high: 70000 },
};
/** State rules let one system serve at most five bedrooms. */
export const MAX_BEDROOMS_PER_SYSTEM = 5;

export type Cost = { total: Range; systems: number; parts: { label: string; range: Range }[] };

export function estimateCost(a: Pick<Answers, "bedrooms" | "site">): Cost {
  const systems = Math.ceil(a.bedrooms / MAX_BEDROOMS_PER_SYSTEM);
  const one = ONE_SYSTEM[a.site];
  const total = { low: one.low * systems, high: one.high * systems };
  const engineering = { low: ENGINEERING.low * systems, high: ENGINEERING.high * systems };
  const permits = { low: PERMITS.low * systems, high: PERMITS.high * systems };
  return {
    total,
    systems,
    parts: [
      { label: "Engineering and soil test", range: engineering },
      { label: "Permits", range: permits },
      {
        label: "The system, digging and closing the old cesspool",
        range: { low: total.low - engineering.low - permits.low, high: total.high - engineering.high - permits.high },
      },
    ],
  };
}

// ---------- Income ----------

/** Yearly household income limits for 1 to 8 people: [80% of area median, 140%]. HHFDC, effective 2026-05-01. */
const INCOME_LIMITS: Record<CountyId, readonly (readonly [number, number])[]> = {
  honolulu: [[86240, 150920], [98560, 172480], [110880, 194040], [123200, 215600], [133120, 232960], [142960, 250180], [152800, 267400], [162640, 284620]],
  maui: [[82880, 145040], [94720, 165760], [106560, 186480], [118400, 207200], [127920, 223860], [137360, 240380], [146880, 257040], [156320, 273560]],
  kauai: [[76160, 133280], [87040, 152320], [97920, 171360], [108720, 190260], [117440, 205520], [126160, 220780], [134880, 236040], [143520, 251160]],
  hawaii: [[67760, 118580], [77440, 135520], [87120, 152460], [96800, 169400], [104560, 182980], [112320, 196560], [120080, 210140], [127840, 223720]],
};

/** The two income lines that split the state's loan tiers, for a household of 1 to 8. */
export function incomeLines(island: IslandId, people: number): { low: number; moderate: number } {
  const row = INCOME_LIMITS[islandById(island).county][Math.min(8, Math.max(1, people)) - 1];
  if (!row) throw new RangeError("Household size must be 1 to 8.");
  return { low: row[0], moderate: row[1] };
}

// ---------- The state loan program ----------

type KnownTier = Exclude<Tier, "unknown">;
type Terms = { share: number; cap: number; rate: number };
/** By the year a loan is approved. Shares and rates are fractions. */
const LOAN_PERIODS: readonly { from: number; to: number; terms: Record<KnownTier, Terms> }[] = [
  { from: 2026, to: 2030, terms: { low: { share: 0.5, cap: 20000, rate: 0.01 }, moderate: { share: 0.25, cap: 10000, rate: 0.02 }, higher: { share: 0, cap: 0, rate: 0.04 } } },
  { from: 2031, to: 2035, terms: { low: { share: 0.4, cap: 16000, rate: 0.03 }, moderate: { share: 0.2, cap: 8000, rate: 0.04 }, higher: { share: 0, cap: 0, rate: 0.06 } } },
  { from: 2036, to: 2040, terms: { low: { share: 0.35, cap: 14000, rate: 0.05 }, moderate: { share: 0.15, cap: 6000, rate: 0.06 }, higher: { share: 0, cap: 0, rate: 0.08 } } },
  { from: 2041, to: 2045, terms: { low: { share: 0.3, cap: 12000, rate: 0.06 }, moderate: { share: 0.1, cap: 4000, rate: 0.07 }, higher: { share: 0, cap: 0, rate: 0.08 } } },
  { from: 2046, to: 2050, terms: { low: { share: 0.25, cap: 10000, rate: 0.06 }, moderate: { share: 0.05, cap: 2000, rate: 0.07 }, higher: { share: 0, cap: 0, rate: 0.08 } } },
];

/** The monthly payment on a loan paid off evenly. */
export function monthlyPayment(principal: number, yearlyRate: number, years: number): number {
  const n = years * 12;
  if (yearlyRate === 0) return principal / n;
  const r = yearlyRate / 12;
  return (principal * r) / (1 - (1 + r) ** -n);
}

export type LoanPeriod = { from: number; to: number; subsidy: number; borrowed: number; rate: number; monthly: number };

/** What the program offers for one project cost, in each approval period. */
export function loanByPeriod(cost: number, tier: KnownTier): LoanPeriod[] {
  const years = tier === "higher" ? 15 : 25;
  return LOAN_PERIODS.map(({ from, to, terms }) => {
    const t = terms[tier];
    const subsidy = Math.min(cost * t.share, t.cap);
    const borrowed = cost - subsidy;
    return { from, to, subsidy, borrowed, rate: t.rate, monthly: monthlyPayment(borrowed, t.rate, years) };
  });
}

/** Whether the program looks open to this household, from the published conditions. It pays for stand-alone conversions only, not ones tied to a renovation. */
export type LoanFit = "phase-1" | "phase-2" | "not-now" | "need-more";

export function loanFit(a: Pick<Answers, "livesThere" | "tier" | "priority" | "renovating">): LoanFit {
  if (!a.livesThere || a.renovating) return "not-now";
  if (a.priority === 3) return "not-now";
  if (a.tier === "unknown" || a.priority === null) return "need-more";
  return a.tier === "higher" ? "phase-2" : "phase-1";
}

// ---------- Urgency ----------

export type Urgency = { level: "now" | "soon" | "can-wait"; reasons: ("shared" | "failing" | "renovating" | "loan" | "priority")[] };

export function urgency(a: Answers): Urgency {
  const reasons: Urgency["reasons"] = [];
  if (a.shared) reasons.push("shared");
  if (a.failing) reasons.push("failing");
  if (a.renovating) reasons.push("renovating");
  if (reasons.length > 0) return { level: "now", reasons };
  const fit = loanFit(a);
  if (fit === "phase-1" || fit === "phase-2") reasons.push("loan");
  if (a.priority === 1 || a.priority === 2) reasons.push("priority");
  return { level: reasons.length > 0 ? "soon" : "can-wait", reasons };
}

// ---------- Schedule ----------

export type Step = { id: string; title: string; detail: string; start: string; days: number; basis: "state" | "ours" };

const STEPS: readonly Omit<Step, "start">[] = [
  { id: "engineer", title: "Choose a wastewater engineer", detail: "Ask two or three licensed civil engineers for a quote.", days: 30, basis: "ours" },
  { id: "design", title: "Soil test and design", detail: "The engineer tests the soil, surveys the lot and draws the plans.", days: 45, basis: "ours" },
  { id: "review", title: "State review", detail: "The Department of Health reads the plans. The state average is about 10 days.", days: 10, basis: "state" },
  { id: "answers", title: "Engineer answers the state", detail: "Plans often come back with comments. The state average is about 25 days.", days: 25, basis: "state" },
  { id: "build", title: "Construction", detail: "A licensed contractor installs the system and closes the cesspool. The state average is about 200 days.", days: 200, basis: "state" },
];

const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => iso(new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000));

/** Today's date in Hawaii, which is always ten hours behind UTC. */
export const hawaiiDay = (now: Date) => iso(new Date(now.getTime() - 10 * 3_600_000));

const START_IN: Record<Timing, number> = { now: 0, year: 60, "few-years": 365, exploring: 365 };

export function schedule(today: string, timing: Timing): { steps: Step[]; finish: string } {
  let day = addDays(today, START_IN[timing]);
  const steps = STEPS.map((s) => {
    const step = { ...s, start: day };
    day = addDays(day, s.days);
    return step;
  });
  return { steps, finish: day };
}

// ---------- Calendar file ----------

export type CalendarEvent = { id: string; title: string; detail: string; day: string };

export function planEvents(today: string, a: Answers): CalendarEvent[] {
  const { steps, finish } = schedule(today, a.timing);
  const events = steps.map((s) => ({ id: s.id, title: s.title, detail: s.detail, day: s.start }));
  events.push({ id: "approval", title: "Approval to use the new system", detail: "Your engineer sends the final report, and the state issues the letter.", day: finish });
  if (loanFit(a) === "phase-2" && today < LOAN_PHASE_2) {
    events.push({ id: "loan", title: "State cesspool loans open to more households", detail: "Phase 2 of the state loan program begins. Check the terms at gems.hawaii.gov/cclp.", day: LOAN_PHASE_2 });
  }
  return events.sort((x, y) => x.day.localeCompare(y.day));
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
/** Calendar lines may hold 75 bytes; longer ones continue on the next line after a space. */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = "", size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}

/** An all-day calendar file that Apple, Google and Outlook calendars can open. */
export function calendarFile(events: CalendarEvent[], now: Date, name: string): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  const compact = (d: string) => d.replace(/-/g, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${icsText(name)}//Cesspool plan//EN`,
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${icsText("Cesspool plan")}`,
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.id}-${compact(e.day)}@cesspool-plan`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.day)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.day, 1))}`,
      `SUMMARY:${icsText(e.title)}`,
      `DESCRIPTION:${icsText(e.detail)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}

export const googleCalendarUrl = (e: CalendarEvent) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.title, details: e.detail, dates: `${e.day.replace(/-/g, "")}/${addDays(e.day, 1).replace(/-/g, "")}` })}`;
