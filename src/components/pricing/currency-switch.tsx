"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CURRENCIES, CURRENCY_COOKIE, type Currency } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const LABEL: Record<Currency, string> = { USD: "$ USD", INR: "₹ INR" };

/** Lets a visitor see prices in another currency (e.g. an Indian family living abroad). Display only. */
export function CurrencySwitch({ current, className }: { current: Currency; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div
      role="group"
      aria-label="Show prices in"
      className={cn("inline-flex rounded-full border bg-background p-0.5 text-xs", className)}
    >
      {CURRENCIES.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={c === current}
          disabled={pending}
          onClick={() => {
            if (c === current) return;
            document.cookie = `${CURRENCY_COOKIE}=${c}; Path=/; Max-Age=31536000; SameSite=Lax`;
            start(() => router.refresh());
          }}
          className={cn(
            "rounded-full px-3 py-1 font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
            c === current ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {LABEL[c]}
        </button>
      ))}
    </div>
  );
}
