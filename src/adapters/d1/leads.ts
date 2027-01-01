import { and, count, eq, gte } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { Lead } from "../../core/leads/model";
import type { LeadCount, LeadWriter } from "../../core/leads/ports";
import { lead } from "../../db/schema";

export class D1LeadWriter implements LeadWriter {
  constructor(private readonly db: DrizzleD1Database) {}

  async add(l: Lead) {
    await this.db.insert(lead).values(l);
  }
}

export class D1LeadCount implements LeadCount {
  constructor(private readonly db: DrizzleD1Database) {}

  async since(email: string, from: Date) {
    const [row] = await this.db.select({ n: count() }).from(lead).where(and(eq(lead.email, email), gte(lead.createdAt, from)));
    return row?.n ?? 0;
  }

  async fromEveryoneSince(from: Date) {
    const [row] = await this.db.select({ n: count() }).from(lead).where(gte(lead.createdAt, from));
    return row?.n ?? 0;
  }
}
