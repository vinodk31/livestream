import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS, type PlanId } from "@/lib/plans";
import { EVENT_PASS_DAYS, PRICES, TAX_NOTE, formatPrice, type Billing, type Currency, type PaidPlanId } from "@/lib/pricing";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CurrencySwitch } from "./currency-switch";

const PITCH: Record<PaidPlanId, string> = {
  basic: `Up to ${PLANS.basic.maxConcurrentViewers} viewers, email invitations, replays for ${PLANS.basic.recordingRetentionDays} days.`,
  plus: `Up to ${PLANS.plus.maxConcurrentViewers} viewers, download the recording, replays for ${PLANS.plus.recordingRetentionDays} days.`,
};

function requestHref(contact: string, plan: PaidPlanId, billing: Billing, currency: Currency, account: string) {
  const what = `${PLANS[plan].name} ${billing === "event" ? `event pass (${EVENT_PASS_DAYS} days)` : "monthly"}`;
  const price = formatPrice(PRICES[plan][currency][billing], currency);
  const subject = `Upgrade to ${what}`;
  const body = `Hi! I'd like to upgrade my ${SITE_NAME} account.\n\nAccount: ${account}\nPlan: ${what}\nPrice shown: ${price}\nEvent date (if any):\n`;
  return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Upgrade options on the Plan card. Until online checkout exists, "Upgrade" emails the team with the
 * account and plan filled in, and an admin switches the plan on after payment.
 */
export function UpgradePanel({
  current,
  currency,
  accountEmail,
  contactEmail,
  highlight,
}: {
  current: PlanId;
  currency: Currency;
  accountEmail: string;
  contactEmail: string | null;
  highlight?: PaidPlanId;
}) {
  const options = (["basic", "plus"] as const).filter((p) =>
    current === "free" ? true : current === "basic" ? p === "plus" : false,
  );
  if (options.length === 0) return null;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Upgrade</p>
        <CurrencySwitch current={currency} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((p) => (
          <div
            key={p}
            className={cn("grid gap-3 rounded-xl border p-4", highlight === p && "border-transparent ring-2 ring-live/70")}
          >
            <div>
              <p className="font-semibold">{PLANS[p].name}</p>
              <p className="text-xs text-muted-foreground">{PITCH[p]}</p>
            </div>
            <p className="text-sm">
              <span className="text-2xl font-semibold tabular-nums">{formatPrice(PRICES[p][currency].event, currency)}</span>{" "}
              <span className="text-muted-foreground">per event</span>
              <span className="text-muted-foreground"> · or {formatPrice(PRICES[p][currency].monthly, currency)}/month</span>
            </p>
            {contactEmail && (
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant={p === "plus" ? "live" : "default"}>
                  <a href={requestHref(contactEmail, p, "event", currency, accountEmail)}>
                    <Mail aria-hidden /> Event pass
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <a href={requestHref(contactEmail, p, "monthly", currency, accountEmail)}>Monthly</a>
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {contactEmail
          ? "Online checkout is coming soon. For now, send us a request and we'll switch your plan on as soon as payment is sorted."
          : "Online checkout is coming soon."}{" "}
        {TAX_NOTE[currency]}
      </p>
    </div>
  );
}
