import { and, asc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { RemovalReason, Review } from "../../core/reviews/model";
import type { ReviewLookup, ReviewWriter } from "../../core/reviews/ports";
import type { ReviewDesk } from "../../core/reviews/queries";
import { contractor, review } from "../../db/schema";

export class D1ReviewWriter implements ReviewWriter {
  constructor(private readonly db: DrizzleD1Database) {}

  async add(r: Review) {
    await this.db.insert(review).values(r);
  }
  async publish(id: string) {
    await this.db.update(review).set({ status: "published", removedFor: null }).where(eq(review.id, id));
  }
  async remove(id: string, reason: RemovalReason) {
    await this.db.update(review).set({ status: "removed", removedFor: reason }).where(eq(review.id, id));
  }
}

export class D1ReviewLookup implements ReviewLookup {
  constructor(private readonly db: DrizzleD1Database) {}

  async exists(leadId: string, contractorId: string) {
    const rows = await this.db.select({ id: review.id }).from(review).where(and(eq(review.leadId, leadId), eq(review.contractorId, contractorId))).limit(1);
    return rows.length > 0;
  }
}

export class D1ReviewDesk implements ReviewDesk {
  constructor(private readonly db: DrizzleD1Database) {}

  async waiting() {
    const rows = await this.db.select({ review, business: contractor.name }).from(review).innerJoin(contractor, eq(contractor.id, review.contractorId)).where(eq(review.status, "waiting")).orderBy(asc(review.createdAt));
    return rows.map((r) => ({ ...r.review, business: r.business }));
  }
}
