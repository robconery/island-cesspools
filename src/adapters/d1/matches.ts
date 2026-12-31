import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { canBeOffered, toListing } from "../../core/contractors/model";
import type { LeadMatches, MatchCandidates, MatchLookup, MatchWriter } from "../../core/matching/ports";
import type { MatchPage, RequestDesk } from "../../core/matching/queries";
import type { IslandId } from "../../core/plan/model";
import { contractor, lead, match, review } from "../../db/schema";
import { introductionsById, ratingsById } from "./contractors";

export class D1MatchCandidates implements MatchCandidates {
  constructor(private readonly db: DrizzleD1Database) {}

  async on(island: IslandId) {
    const [rows, ratings, introductions] = await Promise.all([this.db.select().from(contractor).where(isNotNull(contractor.licenseCheckedOn)), ratingsById(this.db), introductionsById(this.db)]);
    return rows
      .filter((c) => c.islands.includes(island) && canBeOffered(c))
      .map((c) => ({ ...toListing(c), rating: ratings.get(c.id) ?? null, introductions: introductions.get(c.id) ?? 0 }));
  }
}

export class D1MatchLookup implements MatchLookup {
  constructor(private readonly db: DrizzleD1Database) {}

  async forLead(leadId: string) {
    const [row] = await this.db.select().from(lead).where(eq(lead.id, leadId)).limit(1);
    return row ? this.withOffers(row) : null;
  }

  async forToken(token: string) {
    const [row] = await this.db.select().from(lead).where(eq(lead.matchToken, token)).limit(1);
    return row ? this.withOffers(row) : null;
  }

  private async withOffers(row: typeof lead.$inferSelect): Promise<LeadMatches> {
    const { id, createdAt, name, email, phone, island, need, timeline, notes, plan } = row;
    const [offers, ratings] = await Promise.all([
      this.db.select({ contractor, sentAt: match.sentAt, chosenAt: match.chosenAt }).from(match).innerJoin(contractor, eq(contractor.id, match.contractorId)).where(eq(match.leadId, row.id)).orderBy(asc(match.foundAt), asc(match.position)),
      ratingsById(this.db),
    ]);
    return { lead: { id, createdAt, name, email, phone, island, need, timeline, notes, plan }, token: row.matchToken, offers: offers.map((o) => ({ ...o, contractor: { ...o.contractor, rating: ratings.get(o.contractor.id) ?? null } })) };
  }
}

export class D1MatchWriter implements MatchWriter {
  constructor(private readonly db: DrizzleD1Database) {}

  async suggest(o: { leadId: string; contractorIds: string[]; summary: string | null; at: Date }) {
    if (o.summary) await this.db.update(lead).set({ summary: o.summary }).where(eq(lead.id, o.leadId));
    if (o.contractorIds.length) await this.db.insert(match).values(o.contractorIds.map((contractorId, position) => ({ leadId: o.leadId, contractorId, position, foundAt: o.at }))).onConflictDoNothing();
  }

  async send(o: { leadId: string; token: string; contractorIds: string[]; at: Date }) {
    await this.db.batch([
      this.db.update(lead).set({ matchToken: o.token }).where(eq(lead.id, o.leadId)),
      this.db.update(match).set({ sentAt: o.at }).where(and(eq(match.leadId, o.leadId), inArray(match.contractorId, o.contractorIds))),
    ]);
  }

  async choose(c: { leadId: string; contractorId: string; at: Date }) {
    await this.db.update(match).set({ chosenAt: c.at }).where(and(eq(match.leadId, c.leadId), eq(match.contractorId, c.contractorId)));
  }
}

/** The homeowner's private page. Only businesses the owner has sent them are on it. */
export class D1MatchPage implements MatchPage {
  constructor(private readonly db: DrizzleD1Database) {}

  async forToken(token: string) {
    const [row] = await this.db.select({ id: lead.id, name: lead.name, island: lead.island }).from(lead).where(eq(lead.matchToken, token)).limit(1);
    if (!row) return null;
    const [offers, reviewed, ratings] = await Promise.all([
      this.db.select({ contractor, chosenAt: match.chosenAt }).from(match).innerJoin(contractor, eq(contractor.id, match.contractorId)).where(and(eq(match.leadId, row.id), isNotNull(match.sentAt))).orderBy(asc(match.foundAt), asc(match.position)),
      this.db.select({ id: review.contractorId }).from(review).where(eq(review.leadId, row.id)),
      ratingsById(this.db),
    ]);
    const done = new Set(reviewed.map((r) => r.id));
    return {
      firstName: row.name.split(" ")[0] ?? "",
      island: row.island,
      offers: offers
        .filter((o) => o.chosenAt || canBeOffered(o.contractor))
        .map((o) => ({ business: { ...toListing(o.contractor), rating: ratings.get(o.contractor.id) ?? null }, chosen: o.chosenAt !== null, reviewed: done.has(o.contractor.id) })),
    };
  }
}

export class D1RequestDesk implements RequestDesk {
  constructor(private readonly db: DrizzleD1Database) {}

  async recent() {
    const rows = await this.db.select().from(lead).orderBy(desc(lead.createdAt)).limit(100);
    const [offers, reviewed, ratings] = await Promise.all([
      this.db.select({ leadId: match.leadId, contractorId: match.contractorId, name: contractor.name, sentAt: match.sentAt, chosenAt: match.chosenAt }).from(match).innerJoin(contractor, eq(contractor.id, match.contractorId)).orderBy(asc(match.foundAt), asc(match.position)),
      this.db.select({ leadId: review.leadId, contractorId: review.contractorId }).from(review),
      ratingsById(this.db),
    ]);
    const done = new Set(reviewed.map((r) => `${r.leadId} ${r.contractorId}`));
    return rows.map((l) => ({
      id: l.id, createdAt: l.createdAt, name: l.name, email: l.email, phone: l.phone, island: l.island, need: l.need, timeline: l.timeline, notes: l.notes, plan: l.plan, summary: l.summary,
      offers: offers.filter((o) => o.leadId === l.id).map((o) => ({ contractorId: o.contractorId, name: o.name, rating: ratings.get(o.contractorId) ?? null, sent: o.sentAt !== null, chosen: o.chosenAt !== null, reviewed: done.has(`${o.leadId} ${o.contractorId}`) })),
    }));
  }
}
