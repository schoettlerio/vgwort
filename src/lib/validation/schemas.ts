import { z } from "zod";

/** ISSN is eight digits with a hyphen; the final character may be an X checksum. */
const issnSchema = z
  .string()
  .regex(/^\d{4}-\d{3}[\dX]$/i, "Format: 1234-567X")
  .optional();

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(100).optional(),
});

export const requestPasswordResetSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Mindestens 8 Zeichen"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "Mindestens 8 Zeichen"),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100),
});

export const deleteAccountSchema = z.object({
  /** Typed confirmation so an accidental request cannot wipe an account. */
  confirm: z.literal("LÖSCHEN"),
});

export const createSiteSchema = z.object({
  name: z.string().min(1).max(100),
  websiteUrl: z.string().url(),
  vgwortDomain: z
    .string()
    .min(1)
    .regex(/^[a-z0-9]+\.met\.vgwort\.de$/i, "Format: xxxxxx.met.vgwort.de"),
  vgwortApiKey: z.string().min(1),
  vgwortCardNumber: z.string().optional(),
  ownInvolvement: z
    .enum(["AUTHOR", "TRANSLATOR", "PUBLISHER", "NO_PARTICIPATION"])
    .default("AUTHOR"),
  aiDisclaimerAnswer: z.boolean().default(true),
});

export const updateSiteSchema = createSiteSchema.partial().extend({
  dryRun: z.boolean().optional(),
  vgwortApiKey: z.string().min(1).optional(),
});

export const createTextSchema = z.object({
  title: z.string().min(1).max(100),
  canonicalUrl: z.string().url(),
  content: z.string().min(1),
  isHtml: z.boolean().optional(),
  issn: issnSchema,
});

export const updateTextSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  canonicalUrl: z.string().url().optional(),
  content: z.string().min(1).optional(),
  isHtml: z.boolean().optional(),
  issn: issnSchema.or(z.literal("")),
});

export const orderPixelsSchema = z.object({
  count: z.number().int().min(1).max(100),
});

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(60),
});

export const createWebhookSchema = z.object({
  url: z.string().url().startsWith("https://", "Nur HTTPS-Endpunkte erlaubt"),
  events: z
    .array(
      z.enum([
        "text.reportable",
        "text.reported",
        "text.report_failed",
        "pixels.low",
      ]),
    )
    .min(1, "Mindestens ein Ereignis auswählen"),
});

/** Public API: register a text from an external CMS. */
export const publicCreateTextSchema = z.object({
  title: z.string().min(1).max(100),
  url: z.string().url(),
  content: z.string().min(1),
  isHtml: z.boolean().optional(),
  issn: issnSchema,
});
