/**
 * Deterministic environment for unit tests. These are throwaway values and
 * must never match anything used in a real deployment.
 */
process.env.ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");

process.env.STRIPE_PRICE_SOLO_MONTH = "price_solo_month";
process.env.STRIPE_PRICE_SOLO_YEAR = "price_solo_year";
process.env.STRIPE_PRICE_PRO_MONTH = "price_pro_month";
process.env.STRIPE_PRICE_PRO_YEAR = "price_pro_year";
process.env.STRIPE_PRICE_AGENCY_MONTH = "price_agency_month";
process.env.STRIPE_PRICE_AGENCY_YEAR = "price_agency_year";
