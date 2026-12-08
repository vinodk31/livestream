"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS, type PlanId } from "@/lib/plans";
import { EVENT_PASS_DAYS, PRICES, TAX_NOTE, formatPrice, type Billing, type Currency } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { CurrencySwitch } from "./currency-switch";

const FEATURES: Record<PlanId, string[]> = {
  free: [
    `Up to ${PLANS.free.maxConcurrentViewers} viewers at once`,
    "Invite by link, QR code and WhatsApp",
    "Invitation designs and RSVPs",
    `Watch the replay online for ${PLANS.free.recordingRetentionDays} days`,
    `${PLANS.free.maxCohostsPerStream} co-host`,
  ],
  basic: [
    `Up to ${PLANS.basic.maxConcurrentViewers} viewers at once`,
    "Everything in Free",
    "Email invitations and “we’re live” emails",
    `Watch the replay online for ${PLANS.basic.recordingRetentionDays} days`,
    `${PLANS.basic.maxCohostsPerStream} co-hosts`,
  ],
  plus: [
    `Up to ${PLANS.plus.maxConcurrentViewers} viewers at once`,
    "Everything in Basic",
    "Download the recording to keep",
    `Watch the replay online for ${PLANS.plus.recordingRetentionDays} days`,
    `${PLANS.plus.maxCohostsPerStream} co-hosts`,
  ],
};

const BLURB: Record<PlanId, string> = {
  free: "For small gatherings shared by link.",
  basic: "For family events up to 60 screens.",
  plus: "For big days, and the video to keep.",
};

/** Three plans, per event or monthly, in the visitor's currency. */
export function PricingTable({ currency, ctaBase = "/settings" }: { currency: Currency; ctaBase?: string }) {
  const [billing, setBilling] = useState<Billing>("event");
  return (
    <div className="grid gap-8">
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <div role="group" aria-label="Billing" className="inline-flex rounded-full border bg-background p-1 text-sm">
          {(
            [
              ["event", "Per event"],
              ["monthly", "Monthly"],
            ] as const
          ).map(([b, label]) => (
            <button
              key={b}
              type="button"
              aria-pressed={billing === b}
              onClick={() => setBilling(b)}
              className={cn(
                "rounded-full px-4 py-1.5 font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                billing === b ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <CurrencySwitch current={currency} />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {(["free", "basic", "plus"] as const).map((id, i) => {
          const featured = id === "plus";
          const price = id === "free" ? 0 : PRICES[id][currency][billing];
          return (
            <article
              key={id}
              className={cn(
                "il-reveal relative flex flex-col rounded-3xl border bg-card p-7",
                featured && "border-transparent shadow-xl shadow-black/5 ring-2 ring-live/70",
              )}
              style={{ "--i": i } as React.CSSProperties}
            >
              {featured && (
                <span className="absolute -top-3 left-7 rounded-full bg-live px-3 py-1 text-xs font-semibold text-white">
                  Keep the video
                </span>
              )}
              <h3 className="text-lg font-semibold">{PLANS[id].name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{BLURB[id]}</p>
              <p className="mt-5 flex items-baseline gap-1.5">
                <span className="text-4xl font-semibold tracking-tight tabular-nums">{formatPrice(price, currency)}</span>
                <span className="text-sm text-muted-foreground">
                  {id === "free" ? "forever" : billing === "event" ? "per event" : "/ month"}
                </span>
              </p>
              <p className="mt-1 h-5 text-xs text-muted-foreground">
                {id !== "free" && billing === "event" ? `${PLANS[id].name} for ${EVENT_PASS_DAYS} days. No subscription.` : ""}
                {id !== "free" && billing === "monthly" ? "Cancel any time." : ""}
              </p>
              <ul className="mt-6 grid flex-1 content-start gap-2.5 text-sm">
                {FEATURES[id].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-live/10">
                      <Check className="size-3.5 text-live" aria-hidden />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" variant={featured ? "live" : "outline"} className="mt-7 h-11 w-full">
                {id === "free" ? (
                  <Link href="/register">Start free</Link>
                ) : (
                  <Link href={`${ctaBase}?upgrade=${id}&billing=${billing}#plan`}>Choose {PLANS[id].name}</Link>
                )}
              </Button>
            </article>
          );
        })}
      </div>
      <p className="text-center text-xs text-muted-foreground">{TAX_NOTE[currency]}</p>
    </div>
  );
}
