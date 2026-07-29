import { eq } from "drizzle-orm";

import { hasFeature } from "@/lib/billing/subscription";
import { getDb, hasDatabase, sites, users } from "@/lib/db";
import { emailTemplates, getBaseUrl, sendEmail } from "@/lib/email";
import { dispatchWebhook, type WebhookEvent } from "@/lib/webhooks";

interface SiteRecipient {
  userId: string;
  email: string;
  siteName: string;
}

/** Resolves who to notify for a site, or null when the owner is unknown. */
async function resolveRecipient(siteId: string): Promise<SiteRecipient | null> {
  if (!hasDatabase()) return null;
  const db = getDb();

  const site = await db.query.sites.findFirst({
    where: eq(sites.id, siteId),
    columns: { userId: true, name: true },
  });
  if (!site) return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, site.userId),
    columns: { email: true },
  });
  if (!user?.email) return null;

  return { userId: site.userId, email: user.email, siteName: site.name };
}

/**
 * Sends one notification through both channels the customer may have:
 * e-mail (paid plans) and webhooks (agency plan). Never throws — a failing
 * mail provider must not roll back a successful VG-WORT report.
 */
async function notify(input: {
  siteId: string;
  event: WebhookEvent;
  webhookPayload: Record<string, unknown>;
  mail?: { subject: string; html: string };
}): Promise<void> {
  try {
    await dispatchWebhook(input.siteId, input.event, input.webhookPayload);
  } catch (error) {
    console.error("[notify] webhook failed", input.event, error);
  }

  if (!input.mail) return;

  try {
    const recipient = await resolveRecipient(input.siteId);
    if (!recipient) return;
    if (!(await hasFeature(recipient.userId, "emailNotifications"))) return;

    await sendEmail({ to: recipient.email, ...input.mail });
  } catch (error) {
    console.error("[notify] email failed", input.event, error);
  }
}

export async function notifyTextReportable(input: {
  siteId: string;
  textId: string;
  title: string;
  url: string;
}): Promise<void> {
  await notify({
    siteId: input.siteId,
    event: "text.reportable",
    webhookPayload: {
      textId: input.textId,
      title: input.title,
      url: input.url,
    },
    mail: emailTemplates.textReportable({
      title: input.title,
      url: input.url,
      dashboardUrl: `${getBaseUrl()}/dashboard/sites/${input.siteId}/texts/${input.textId}`,
    }),
  });
}

export async function notifyTextReported(input: {
  siteId: string;
  textId: string;
  title: string;
  url: string;
}): Promise<void> {
  await notify({
    siteId: input.siteId,
    event: "text.reported",
    webhookPayload: {
      textId: input.textId,
      title: input.title,
      url: input.url,
    },
    mail: emailTemplates.textReported({
      title: input.title,
      url: input.url,
      dashboardUrl: `${getBaseUrl()}/dashboard/sites/${input.siteId}/texts/${input.textId}`,
    }),
  });
}

export async function notifyReportFailed(input: {
  siteId: string;
  textId: string;
  title: string;
  error: string;
}): Promise<void> {
  await notify({
    siteId: input.siteId,
    event: "text.report_failed",
    webhookPayload: {
      textId: input.textId,
      title: input.title,
      error: input.error,
    },
    mail: emailTemplates.reportFailed({
      title: input.title,
      error: input.error,
      dashboardUrl: `${getBaseUrl()}/dashboard/sites/${input.siteId}/texts/${input.textId}`,
    }),
  });
}

export async function notifyPixelsLow(input: {
  siteId: string;
  siteName: string;
  remaining: number;
}): Promise<void> {
  await notify({
    siteId: input.siteId,
    event: "pixels.low",
    webhookPayload: {
      siteId: input.siteId,
      remaining: input.remaining,
    },
    mail: emailTemplates.pixelsLow({
      siteName: input.siteName,
      remaining: input.remaining,
      siteUrl: `${getBaseUrl()}/dashboard/sites/${input.siteId}`,
    }),
  });
}
