import "server-only";
import { cookies, headers } from "next/headers";
import { CURRENCY_COOKIE, currencyForCountry, isCurrency, type Currency } from "@/lib/pricing";

/**
 * The currency to show prices in: the visitor's own choice if they switched, otherwise
 * their country from Vercel's edge (`x-vercel-ip-country`, set by Vercel and not by the browser).
 */
export async function displayCurrency(): Promise<Currency> {
  const chosen = (await cookies()).get(CURRENCY_COOKIE)?.value;
  if (isCurrency(chosen)) return chosen;
  return currencyForCountry((await headers()).get("x-vercel-ip-country"));
}
