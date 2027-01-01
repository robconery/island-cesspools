import { islandById, ISLANDS, type IslandId, type Timing } from "../plan/model";
import type { Mail } from "../shared/ports";

export const NEEDS = [
  { id: "convert", label: "Replace my cesspool" },
  { id: "quote", label: "Get a price first" },
  { id: "engineer", label: "Find an engineer" },
  { id: "failing", label: "My cesspool is failing" },
  { id: "list", label: "Info and a contractor list" },
  { id: "unsure", label: "I'm not sure yet" },
] as const;
export type NeedId = (typeof NEEDS)[number]["id"];

export const TIMELINES: readonly { id: Timing; label: string }[] = [
  { id: "now", label: "As soon as possible" },
  { id: "year", label: "Within a year" },
  { id: "few-years", label: "In the next few years" },
  { id: "exploring", label: "Just looking for now" },
];

export type Lead = {
  id: string;
  createdAt: Date;
  name: string;
  email: string;
  phone: string | null;
  island: IslandId;
  need: NeedId;
  timeline: Timing;
  notes: string | null;
  /** The plan's link parameters, when the request came from a plan. */
  plan: string | null;
};

export type LeadInput = {
  name: string;
  email: string;
  phone: string;
  island: string;
  need: string;
  timeline: string;
  notes: string;
  plan: string | null;
  consent: boolean;
};

export type LeadField = "name" | "email" | "island" | "need" | "timeline" | "consent" | "phone" | "notes";

/** A request was incomplete. Each message is written for the person at the form. */
export class InvalidLead extends Error {
  constructor(readonly fields: Partial<Record<LeadField, string>>) {
    super("Please check the highlighted answers.");
  }
}
/** Too many requests from one address. The message is written for the person at the form. */
export class TooManyRequests extends Error {
  constructor() {
    super("We already have your request. We'll email you soon.");
  }
}

export const MAX_PER_DAY = 3;
/**
 * Requests from everyone in a day before the site stops sending email about them. Past this
 * it is almost certainly a robot using the form to email strangers. Requests are still saved.
 */
export const MAX_MAILED_PER_DAY = 50;
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** Checks a request and returns it clean, or throws InvalidLead naming every field to fix. */
export function newLead(id: string, now: Date, i: LeadInput): Lead {
  const fields: Partial<Record<LeadField, string>> = {};
  const name = oneLine(i.name);
  const email = i.email.trim().toLowerCase();
  const phone = oneLine(i.phone);
  const notes = i.notes.trim();
  const island = ISLANDS.find((x) => x.id === i.island)?.id;
  const need = NEEDS.find((x) => x.id === i.need)?.id;
  const timeline = TIMELINES.find((x) => x.id === i.timeline)?.id;
  if (!name || name.length > 100) fields.name = "Tell us your name.";
  // Length first: this pattern takes minutes on a very long address.
  if (email.length > 200 || !EMAIL.test(email)) fields.email = "Enter an email address we can reply to.";
  if (phone.length > 40) fields.phone = "That phone number is too long.";
  if (notes.length > 2000) fields.notes = "Keep this under 2,000 characters.";
  if (!island) fields.island = "Choose your island.";
  if (!need) fields.need = "Choose what you need.";
  if (!timeline) fields.timeline = "Choose a timeline.";
  if (!i.consent) fields.consent = "We need your permission to pass your details to a contractor.";
  if (Object.keys(fields).length > 0 || !island || !need || !timeline) throw new InvalidLead(fields);
  return { id, createdAt: now, name, email, phone: phone || null, island, need, timeline, notes: notes || null, plan: i.plan };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const needLabel = (id: NeedId) => NEEDS.find((n) => n.id === id)?.label ?? id;
const timelineLabel = (id: Timing) => TIMELINES.find((t) => t.id === id)?.label ?? id;

const HAWAII_TIME = new Intl.DateTimeFormat("sv-SE", { timeZone: "Pacific/Honolulu", dateStyle: "short", timeStyle: "short" });

/** One spreadsheet row, in the column order of docs/google/leads-sheet.gs. */
export function sheetRow(lead: Lead, siteUrl: string): string[] {
  return [
    HAWAII_TIME.format(lead.createdAt),
    lead.name,
    lead.email,
    lead.phone ?? "",
    islandById(lead.island).name,
    needLabel(lead.need),
    timelineLabel(lead.timeline),
    lead.notes ?? "",
    lead.plan ? `${siteUrl}/plan/result?${lead.plan}` : "",
    lead.id,
  ];
}

/** The email that tells the site's owner about a new request. */
export function ownerMail(lead: Lead, to: string, siteUrl: string): Mail {
  const rows: [string, string][] = [
    ["Name", lead.name],
    ["Email", lead.email],
    ["Phone", lead.phone ?? "Not given"],
    ["Island", islandById(lead.island).name],
    ["Need", needLabel(lead.need)],
    ["Timeline", timelineLabel(lead.timeline)],
    ["Notes", lead.notes ?? "None"],
  ];
  if (lead.plan) rows.push(["Their plan", `${siteUrl}/plan/result?${lead.plan}`]);
  return {
    to,
    subject: `New request: ${needLabel(lead.need)}, ${islandById(lead.island).name}`,
    text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nThey agreed to have these details shared with one local contractor or engineer at a time.`,
    html: `<table style="font:16px/1.5 sans-serif;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:6px 20px 6px 0;color:#4b6470;vertical-align:top">${k}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join("")}</table><p style="font:14px/1.5 sans-serif;color:#4b6470">They agreed to have these details shared with one local contractor or engineer at a time.</p>`,
  };
}

/** Tells the owner that the day's email limit was reached, so quiet is never mistaken for no requests. */
export function pausedMail(to: string, siteUrl: string): Mail {
  const text = `${siteUrl} has had ${MAX_MAILED_PER_DAY} requests in 24 hours, which may be a robot. New requests are still saved, but emails about them are paused until it slows down.`;
  return { to, subject: "Request emails are paused", text, html: `<p style="font:16px/1.5 sans-serif">${esc(text)}</p>` };
}

/** The confirmation the homeowner gets. It repeats nothing they typed, so it can't be used to send someone else a message. */
export function homeownerMail(lead: Lead, siteUrl: string, appName: string): Mail {
  const paragraphs = [
    "Thanks for your request. A person reads every one.",
    `We'll look for a licensed contractor or engineer who works on ${islandById(lead.island).name}, and email you before we pass on your details. If we don't have anyone there yet, we'll tell you that too.`,
    "You don't have to accept any quote, and we never charge homeowners.",
  ];
  const link = lead.plan ? `${siteUrl}/plan/result?${lead.plan}` : `${siteUrl}/plan`;
  const linkText = lead.plan ? "Open your plan again" : "Make a cesspool plan";
  const closing = "If this wasn't you, reply and we'll delete the request.";
  return {
    to: lead.email,
    subject: "We got your cesspool request",
    text: `Aloha,\n\n${paragraphs.join("\n\n")}\n\n${linkText}: ${link}\n\n${closing}\n\n${appName}`,
    html: `<div style="font:16px/1.6 sans-serif;color:#12394a;max-width:520px"><p>Aloha,</p>${paragraphs.map((p) => `<p>${p}</p>`).join("")}<p><a href="${esc(link)}" style="color:#0c6470">${linkText}</a></p><p>${closing}</p><p>${esc(appName)}</p></div>`,
  };
}
