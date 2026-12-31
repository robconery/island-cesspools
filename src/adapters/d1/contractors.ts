import { avg, count, eq, isNotNull } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { Contractor, Rating } from "../../core/contractors/model";
import type { ContractorLookup, ContractorWriter } from "../../core/contractors/ports";
import type { ContractorDesk } from "../../core/contractors/queries";
import { contractor, match, review } from "../../db/schema";

/** Average and count of the reviews that count, by contractor id. */
export async function ratingsById(db: DrizzleD1Database): Promise<Map<string, Rating>> {
  const rows = await db.select({ id: review.contractorId, average: avg(review.rating), n: count() }).from(review).where(eq(review.status, "published")).groupBy(review.contractorId);
  return new Map(rows.map((r) => [r.id, { average: Number(r.average), count: r.n }]));
}

/** How many homeowners each contractor has been introduced to. */
export async function introductionsById(db: DrizzleD1Database): Promise<Map<string, number>> {
  const rows = await db.select({ id: match.contractorId, n: count() }).from(match).where(isNotNull(match.chosenAt)).groupBy(match.contractorId);
  return new Map(rows.map((r) => [r.id, r.n]));
}

export class D1ContractorDesk implements ContractorDesk {
  constructor(private readonly db: DrizzleD1Database) {}

  async everyone() {
    const [rows, ratings, introductions] = await Promise.all([this.db.select().from(contractor).orderBy(contractor.name), ratingsById(this.db), introductionsById(this.db)]);
    return rows.map((c) => ({ ...c, rating: ratings.get(c.id) ?? null, introductions: introductions.get(c.id) ?? 0 }));
  }

  async one(id: string) {
    return (await this.everyone()).find((c) => c.id === id) ?? null;
  }
}

export class D1ContractorLookup implements ContractorLookup {
  constructor(private readonly db: DrizzleD1Database) {}

  async withId(id: string) {
    const [row] = await this.db.select().from(contractor).where(eq(contractor.id, id)).limit(1);
    return row ?? null;
  }
}

export class D1ContractorWriter implements ContractorWriter {
  constructor(private readonly db: DrizzleD1Database) {}

  async put(c: Contractor) {
    await this.db.insert(contractor).values(c).onConflictDoUpdate({ target: contractor.id, set: c });
  }
}
