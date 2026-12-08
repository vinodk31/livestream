/**
 * What paid plans cost. Prices are set per market (not converted from dollars), so India gets
 * rupee prices that make sense locally. Display only: the payment provider charges by billing country.
 */
export const CURRENCIES = ["USD", "INR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export type Billing = "event" | "monthly";
export type PaidPlanId = "basic" | "plus";

/** An event pass is the plan for this many days: the event, then time to share the replay. */
export const EVENT_PASS_DAYS = 30;

export const PRICES: Record<PaidPlanId, Record<Currency, Record<Billing, number>>> = {
  basic: { USD: { event: 9, monthly: 12 }, INR: { event: 299, monthly: 399 } },
  plus: { USD: { event: 29, monthly: 39 }, INR: { event: 999, monthly: 1299 } },
};

const LOCALE: Record<Currency, string> = { USD: "en-US", INR: "en-IN" };

export function formatPrice(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALE[currency], { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

/** Shown under prices. Indian consumers expect tax-inclusive prices; elsewhere tax is added at checkout. */
export const TAX_NOTE: Record<Currency, string> = {
  USD: "Prices in US dollars. Sales tax added at checkout where it applies.",
  INR: "Prices in Indian rupees, including GST.",
};

export const CURRENCY_COOKIE = "il_currency";

export function isCurrency(v: unknown): v is Currency {
  return typeof v === "string" && (CURRENCIES as readonly string[]).includes(v);
}

/** India sees rupees; everyone else sees dollars until we add more markets. */
export function currencyForCountry(country: string | null | undefined): Currency {
  return country?.toUpperCase() === "IN" ? "INR" : "USD";
}
