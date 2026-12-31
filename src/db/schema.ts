import { sqliteTable, text, integer, index, primaryKey, uniqueIndex } from "drizzle-orm/sqlite-core";

const ts = (name: string) => integer(name, { mode: "timestamp_ms" });

// ---------- Auth (Better Auth's core tables) ----------

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: ts("created_at").notNull(),
  updatedAt: ts("updated_at").notNull(),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: ts("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: ts("created_at").notNull(),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: ts("access_token_expires_at"),
    refreshTokenExpiresAt: ts("refresh_token_expires_at"),
    scope: text("scope"),
    idToken: text("id_token"),
    password: text("password"),
    createdAt: ts("created_at").notNull(),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: ts("expires_at").notNull(),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// ---------- Billing ----------

/** One row per user who has ever reached Stripe. No row means the free plan. */
export const subscription = sqliteTable(
  "subscription",
  {
    userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
    stripeCustomerId: text("stripe_customer_id").notNull().unique(),
    stripeSubscriptionId: text("stripe_subscription_id"),
    plan: text("plan").notNull().default("free"),
    status: text("status").notNull().default("none"),
    currentPeriodEnd: ts("current_period_end"),
    cancelAtPeriodEnd: integer("cancel_at_period_end", { mode: "boolean" }).notNull().default(false),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [index("subscription_customer_idx").on(t.stripeCustomerId)],
);

// ---------- Leads ----------

/** A homeowner's request to be put in touch with a contractor or engineer. */
export const lead = sqliteTable(
  "lead",
  {
    id: text("id").primaryKey(),
    createdAt: ts("created_at").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    island: text("island", { enum: ["hawaii", "maui", "oahu", "kauai", "molokai", "lanai"] }).notNull(),
    need: text("need", { enum: ["convert", "quote", "engineer", "failing", "unsure"] }).notNull(),
    timeline: text("timeline", { enum: ["now", "year", "few-years", "exploring"] }).notNull(),
    notes: text("notes"),
    plan: text("plan"),
    /** The secret in the homeowner's link to their matches. Null until matches are sent. */
    matchToken: text("match_token"),
    /** One line from the AI for the site's owner. */
    summary: text("summary"),
  },
  (t) => [index("lead_email_idx").on(t.email, t.createdAt), uniqueIndex("lead_match_token_idx").on(t.matchToken)],
);

// ---------- Contractors ----------

type Island = "hawaii" | "maui" | "oahu" | "kauai" | "molokai" | "lanai";
type Service = "septic" | "aerobic" | "sewer" | "closure" | "pumping" | "design";

/** A contractor or engineer. Never shown on the public site. Offered to homeowners only once license_checked_on is set. */
export const contractor = sqliteTable("contractor", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["contractor", "engineer"] }).notNull(),
  islands: text("islands", { mode: "json" }).$type<Island[]>().notNull(),
  services: text("services", { mode: "json" }).$type<Service[]>().notNull(),
  licenseNumber: text("license_number"),
  licenseClass: text("license_class", { enum: ["A", "C-9", "C-37", "C-37a", "C-43", "PE"] }),
  licenseCheckedOn: text("license_checked_on"),
  phone: text("phone"),
  website: text("website"),
  about: text("about"),
  leadEmail: text("lead_email"),
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  privateNote: text("private_note"),
});

/** A business that fits a request. The homeowner sees it once sent_at is set, and is introduced at chosen_at. */
export const match = sqliteTable(
  "match",
  {
    leadId: text("lead_id").notNull().references(() => lead.id, { onDelete: "cascade" }),
    contractorId: text("contractor_id").notNull().references(() => contractor.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    foundAt: ts("found_at").notNull(),
    sentAt: ts("sent_at"),
    chosenAt: ts("chosen_at"),
  },
  (t) => [primaryKey({ columns: [t.leadId, t.contractorId] }), index("match_contractor_idx").on(t.contractorId)],
);

/** A review from a homeowner we introduced. */
export const review = sqliteTable(
  "review",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id").notNull().references(() => lead.id, { onDelete: "cascade" }),
    contractorId: text("contractor_id").notNull().references(() => contractor.id, { onDelete: "cascade" }),
    island: text("island", { enum: ["hawaii", "maui", "oahu", "kauai", "molokai", "lanai"] }).notNull(),
    rating: integer("rating").notNull(),
    text: text("text").notNull(),
    name: text("name").notNull(),
    createdAt: ts("created_at").notNull(),
    status: text("status", { enum: ["waiting", "published", "removed"] }).notNull().default("waiting"),
    removedFor: text("removed_for"),
  },
  (t) => [uniqueIndex("review_once_idx").on(t.leadId, t.contractorId), index("review_contractor_idx").on(t.contractorId, t.status)],
);
