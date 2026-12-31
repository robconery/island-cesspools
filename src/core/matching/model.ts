import { ratingScore, type RatedListing, type ServiceId, serviceLabel } from "../contractors/model";
import { type Lead, NEEDS, TIMELINES } from "../leads/model";
import { islandById } from "../plan/model";
import type { Mail } from "../shared/ports";

export const MAX_MATCHES = 3;

/** What a request asks for, in terms the list can be searched by. */
export type Reading = {
  who: "contractor" | "engineer" | "either";
  services: ServiceId[];
  /** One line for the site's owner. Never shown to anyone else. */
  summary: string | null;
};

/** What the AI is given: no name, email or phone. */
export type RequestFacts = Pick<Lead, "need" | "timeline" | "island" | "notes">;

/** The reading to use when the AI is off or fails: worked out from the need they picked. */
export function plainReading(lead: Pick<Lead, "need">): Reading {
  if (lead.need === "engineer") return { who: "engineer", services: ["design"], summary: null };
  if (lead.need === "failing") return { who: "contractor", services: ["septic", "pumping"], summary: null };
  return { who: "either", services: ["septic"], summary: null };
}

export type Candidate = RatedListing & { /** Introductions already made, so unrated businesses take turns. */ introductions: number };

/**
 * Picks who to suggest. Services that fit come first, then ratings, then whoever has had fewest
 * introductions. What a business pays is not an input here, so it can't change the order.
 */
export function rankMatches(candidates: Candidate[], reading: Reading, max = MAX_MATCHES): Candidate[] {
  const fit = (c: Candidate) => c.services.filter((s) => reading.services.includes(s)).length;
  return candidates
    .filter((c) => reading.who === "either" || c.kind === reading.who)
    .sort((a, b) => fit(b) - fit(a) || ratingScore(b.rating) - ratingScore(a.rating) || a.introductions - b.introductions || a.name.localeCompare(b.name))
    .slice(0, max);
}

/** The page or action was asked for something that isn't there. The message is written for the person using it. */
export class MatchNotFound extends Error {
  constructor() {
    super("We couldn't find that. Open the link from your email again.");
  }
}
/** Those matches can't be sent. The message is written for the site's owner. */
export class CannotSend extends Error {}

// ---------- Emails ----------

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const BODY = "font:16px/1.6 sans-serif;color:#12394a;max-width:520px";
const BUTTON = "display:inline-block;background:#0b6470;color:#fff;text-decoration:none;font-weight:600;padding:13px 24px;border-radius:99px";
export const matchUrl = (siteUrl: string, token: string) => `${siteUrl}/match/${token}`;
export const ratingText = (r: RatedListing["rating"]) => (r ? `${r.average.toFixed(1)} out of 5 from ${r.count} ${r.count === 1 ? "review" : "reviews"}` : "No reviews yet");

/** Tells a homeowner who fits. Sent only when the owner presses send. It repeats nothing they typed. */
export function matchesMail(lead: Lead, matches: RatedListing[], token: string, siteUrl: string, appName: string): Mail {
  const island = islandById(lead.island).name;
  const url = matchUrl(siteUrl, token);
  const one = matches.length === 1;
  const line = (m: RatedListing) => ({ license: `License ${m.licenseNumber ?? ""}, class ${m.licenseClass ?? ""}`, services: m.services.map(serviceLabel).join(", ") });
  const intro = `${one ? "This business works" : `These ${matches.length} businesses work`} on ${island} and ${one ? "fits" : "fit"} what you asked for. We checked ${one ? "its license" : "each license"} with the state.`;
  const next = "Nobody has your details yet. Choose who you'd like to hear from and we'll introduce you.";
  const paid = "A business may pay us for an introduction. That doesn't change who we suggest or the order.";
  return {
    to: lead.email,
    subject: `${matches.length} cesspool ${one ? "match" : "matches"} on ${island}`,
    text: `Aloha,\n\n${intro}\n\n${matches.map((m) => `${m.name}\n${ratingText(m.rating)}\n${line(m).license}\n${line(m).services}`).join("\n\n")}\n\n${next}\n${url}\n\n${paid}\n\n${appName}`,
    html: `<div style="${BODY}"><p>Aloha,</p><p>${intro}</p>${matches
      .map((m) => `<div style="border-top:1px solid #eadfca;padding:14px 0"><strong style="font-size:18px">${esc(m.name)}</strong><br>${ratingText(m.rating)}<br><span style="color:#3f5f6d">${esc(line(m).license)}<br>${esc(line(m).services)}</span></div>`)
      .join("")}<p>${next}</p><p><a href="${esc(url)}" style="${BUTTON}">Choose who to meet</a></p><p style="font-size:14px;color:#3f5f6d">${paid}</p><p>${esc(appName)}</p></div>`,
  };
}

/** The introduction a business gets once a homeowner has chosen it. */
export function introductionMail(lead: Lead, business: { name: string }, to: string, siteUrl: string): Mail {
  const rows: [string, string][] = [
    ["Business", business.name],
    ["Name", lead.name],
    ["Email", lead.email],
    ["Phone", lead.phone ?? "Not given"],
    ["Island", islandById(lead.island).name],
    ["Need", NEEDS.find((n) => n.id === lead.need)?.label ?? lead.need],
    ["Timeline", TIMELINES.find((t) => t.id === lead.timeline)?.label ?? lead.timeline],
    ["Notes", lead.notes ?? "None"],
  ];
  if (lead.plan) rows.push(["Their plan", `${siteUrl}/plan/result?${lead.plan}`]);
  const ask = "This homeowner chose this business and asked to hear from it. Please reply to them directly.";
  return {
    to,
    subject: `Introduction for ${business.name}: ${islandById(lead.island).name} homeowner`,
    text: `${ask}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`,
    html: `<div style="${BODY}"><p>${ask}</p><table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:6px 20px 6px 0;color:#3f5f6d;vertical-align:top">${k}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join("")}</table></div>`,
  };
}

/** Asks a homeowner how a business they met did. */
export function reviewRequestMail(lead: Lead, business: { name: string }, token: string, siteUrl: string, appName: string): Mail {
  const url = matchUrl(siteUrl, token);
  const text = `How did it go with ${business.name}? Good or bad, your review helps the next homeowner on ${islandById(lead.island).name} choose.`;
  return {
    to: lead.email,
    subject: `How was ${business.name}?`,
    text: `Aloha,\n\n${text}\n\n${url}\n\n${appName}`,
    html: `<div style="${BODY}"><p>Aloha,</p><p>${esc(text)}</p><p><a href="${esc(url)}" style="${BUTTON}">Write a review</a></p><p>${esc(appName)}</p></div>`,
  };
}
