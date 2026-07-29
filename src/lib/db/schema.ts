import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  integer,
} from "drizzle-orm/pg-core";

export const ownInvolvementEnum = pgEnum("own_involvement", [
  "AUTHOR",
  "TRANSLATOR",
  "PUBLISHER",
  "NO_PARTICIPATION",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "draft",
  "counting",
  "reportable",
  "reported",
  "rejected",
  "too_short",
]);

export const pixelStatusEnum = pgEnum("pixel_status", [
  "available",
  "assigned",
]);

export const planEnum = pgEnum("plan", ["free", "solo", "pro", "agency"]);

export const billingIntervalEnum = pgEnum("billing_interval", [
  "month",
  "year",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "trialing",
  "past_due",
  "canceled",
  "incomplete",
]);

export const webhookDeliveryStatusEnum = pgEnum("webhook_delivery_status", [
  "pending",
  "success",
  "failed",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    name: text("name"),
    emailVerified: timestamp("email_verified", { mode: "date" }),
    image: text("image"),
    passwordHash: text("password_hash"),
    /** Stripe customer, created lazily on first checkout. */
    stripeCustomerId: text("stripe_customer_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
);

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (table) => [
    primaryKey({ columns: [table.provider, table.providerAccountId] }),
  ],
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.identifier, table.token] }),
  ],
);

export const sites = pgTable(
  "sites",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    websiteUrl: text("website_url").notNull(),
    vgwortDomain: text("vgwort_domain").notNull(),
    vgwortApiKeyEncrypted: text("vgwort_api_key_encrypted").notNull(),
    vgwortCardNumber: text("vgwort_card_number"),
    ownInvolvement: ownInvolvementEnum("own_involvement")
      .notNull()
      .default("AUTHOR"),
    aiDisclaimerAnswer: boolean("ai_disclaimer_answer").notNull().default(true),
    dryRun: boolean("dry_run").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sites_user_id_idx").on(table.userId)],
);

export const texts = pgTable(
  "texts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    canonicalUrl: text("canonical_url").notNull(),
    contentHtml: text("content_html"),
    contentPlain: text("content_plain").notNull(),
    charCount: integer("char_count").notNull().default(0),
    /**
     * Required by the METIS reform (resolved 2025-05-24) for texts of 10.000+
     * characters carrying a counting pixel. Optional below that threshold.
     */
    issn: text("issn"),
    publicCode: text("public_code"),
    privateCode: text("private_code"),
    pixelDomain: text("pixel_domain"),
    reportStatus: reportStatusEnum("report_status")
      .notNull()
      .default("draft"),
    accessCheckedAt: timestamp("access_checked_at", { withTimezone: true }),
    reportedAt: timestamp("reported_at", { withTimezone: true }),
    reportError: text("report_error"),
    messageCreatedDate: text("message_created_date"),
    /** Set once the matching notification mail went out, so we never send twice. */
    notifiedReportableAt: timestamp("notified_reportable_at", {
      withTimezone: true,
    }),
    notifiedReportedAt: timestamp("notified_reported_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("texts_site_canonical_url_idx").on(
      table.siteId,
      table.canonicalUrl,
    ),
    index("texts_site_id_idx").on(table.siteId),
    index("texts_report_status_idx").on(table.reportStatus),
  ],
);

export const pixelPool = pgTable(
  "pixel_pool",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    publicCode: text("public_code").notNull(),
    privateCode: text("private_code").notNull(),
    domain: text("domain").notNull(),
    status: pixelStatusEnum("status").notNull().default("available"),
    assignedTextId: uuid("assigned_text_id").references(() => texts.id, {
      onDelete: "set null",
    }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    orderedAt: timestamp("ordered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("pixel_pool_site_public_code_idx").on(
      table.siteId,
      table.publicCode,
    ),
    index("pixel_pool_site_status_idx").on(table.siteId, table.status),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("audit_log_site_id_idx").on(table.siteId)],
);

/**
 * One row per user, created on the first successful checkout. Users without a
 * row are on the free plan — see getUserPlan().
 */
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    plan: planEnum("plan").notNull().default("free"),
    interval: billingIntervalEnum("interval").notNull().default("year"),
    status: subscriptionStatusEnum("status").notNull().default("active"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    stripePriceId: text("stripe_price_id"),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("subscriptions_user_id_idx").on(table.userId),
    index("subscriptions_stripe_subscription_id_idx").on(
      table.stripeSubscriptionId,
    ),
  ],
);

/** Stripe events we already handled, so retries stay idempotent. */
export const processedStripeEvents = pgTable("processed_stripe_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** SHA-256 of the token — the plaintext only ever lives in the email. */
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("password_reset_tokens_hash_idx").on(table.tokenHash),
    index("password_reset_tokens_user_id_idx").on(table.userId),
  ],
);

export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** SHA-256 of the full key. The plaintext is shown exactly once on creation. */
    keyHash: text("key_hash").notNull(),
    /** First characters, for recognising a key in the UI. */
    keyPrefix: text("key_prefix").notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("api_keys_hash_idx").on(table.keyHash),
    index("api_keys_site_id_idx").on(table.siteId),
  ],
);

export const webhookEndpoints = pgTable(
  "webhook_endpoints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    /** Encrypted at rest; used to sign outgoing payloads. */
    secretEncrypted: text("secret_encrypted").notNull(),
    events: jsonb("events").$type<string[]>().notNull().default([]),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("webhook_endpoints_site_id_idx").on(table.siteId)],
);

export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    endpointId: uuid("endpoint_id")
      .notNull()
      .references(() => webhookEndpoints.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    payload: jsonb("payload").notNull(),
    status: webhookDeliveryStatusEnum("status").notNull().default("pending"),
    statusCode: integer("status_code"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("webhook_deliveries_endpoint_id_idx").on(table.endpointId),
    index("webhook_deliveries_status_idx").on(table.status),
  ],
);

/**
 * Counter buckets for rate limiting. Kept in the database rather than in
 * memory because serverless instances are short-lived and not shared.
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** One row per cron invocation, so failures are visible after the fact. */
export const cronRuns = pgTable(
  "cron_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    dryRun: boolean("dry_run").notNull().default(true),
    sitesProcessed: integer("sites_processed").notNull().default(0),
    statusUpdated: integer("status_updated").notNull().default(0),
    reported: integer("reported").notNull().default(0),
    failed: integer("failed").notNull().default(0),
    errors: jsonb("errors").$type<string[]>().notNull().default([]),
  },
  (table) => [index("cron_runs_started_at_idx").on(table.startedAt)],
);

export const usersRelations = relations(users, ({ many, one }) => ({
  sites: many(sites),
  subscription: one(subscriptions, {
    fields: [users.id],
    references: [subscriptions.userId],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  site: one(sites, { fields: [apiKeys.siteId], references: [sites.id] }),
}));

export const webhookEndpointsRelations = relations(
  webhookEndpoints,
  ({ one, many }) => ({
    site: one(sites, {
      fields: [webhookEndpoints.siteId],
      references: [sites.id],
    }),
    deliveries: many(webhookDeliveries),
  }),
);

export const webhookDeliveriesRelations = relations(
  webhookDeliveries,
  ({ one }) => ({
    endpoint: one(webhookEndpoints, {
      fields: [webhookDeliveries.endpointId],
      references: [webhookEndpoints.id],
    }),
  }),
);

export const sitesRelations = relations(sites, ({ one, many }) => ({
  user: one(users, { fields: [sites.userId], references: [users.id] }),
  texts: many(texts),
  pixelPool: many(pixelPool),
  auditLogs: many(auditLog),
  apiKeys: many(apiKeys),
  webhookEndpoints: many(webhookEndpoints),
}));

export const textsRelations = relations(texts, ({ one }) => ({
  site: one(sites, { fields: [texts.siteId], references: [sites.id] }),
}));

export const pixelPoolRelations = relations(pixelPool, ({ one }) => ({
  site: one(sites, { fields: [pixelPool.siteId], references: [sites.id] }),
  assignedText: one(texts, {
    fields: [pixelPool.assignedTextId],
    references: [texts.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type Site = typeof sites.$inferSelect;
export type Text = typeof texts.$inferSelect;
export type PixelPoolEntry = typeof pixelPool.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type ApiKey = typeof apiKeys.$inferSelect;
export type WebhookEndpoint = typeof webhookEndpoints.$inferSelect;
export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;
export type CronRun = typeof cronRuns.$inferSelect;
export type ReportStatus = (typeof reportStatusEnum.enumValues)[number];
export type OwnInvolvement = (typeof ownInvolvementEnum.enumValues)[number];
export type SubscriptionStatus =
  (typeof subscriptionStatusEnum.enumValues)[number];
