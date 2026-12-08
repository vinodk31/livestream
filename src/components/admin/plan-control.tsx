"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { setUserPlanAction } from "@/app/(app)/admin/actions";
import { PLANS, type PlanId } from "@/lib/plans";
import { EVENT_PASS_DAYS } from "@/lib/pricing";
import { toast } from "./toaster";

const OPTIONS: { value: string; label: string; plan: PlanId; days: number | null }[] = [
  { value: "free", label: "Free", plan: "free", days: null },
  { value: "basic:event", label: `Basic · event pass (${EVENT_PASS_DAYS} days)`, plan: "basic", days: EVENT_PASS_DAYS },
  { value: "basic:year", label: "Basic · 1 year", plan: "basic", days: 365 },
  { value: "basic:forever", label: "Basic · no end date", plan: "basic", days: null },
  { value: "plus:event", label: `Plus · event pass (${EVENT_PASS_DAYS} days)`, plan: "plus", days: EVENT_PASS_DAYS },
  { value: "plus:year", label: "Plus · 1 year", plan: "plus", days: 365 },
  { value: "plus:forever", label: "Plus · no end date", plan: "plus", days: null },
];

/** Admin: change a user's plan after they've paid (until online checkout exists). */
export function PlanControl({ userId, email, plan }: { userId: string; email: string; plan: PlanId }) {
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Plan for {email}</span>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      <select
        disabled={pending}
        value=""
        onChange={(e) => {
          const o = OPTIONS.find((x) => x.value === e.target.value);
          if (!o) return;
          if (!window.confirm(`Set ${email} to ${o.label}?`)) return;
          start(async () => {
            const r = await setUserPlanAction(userId, o.plan, o.days);
            toast(r.ok, r.message);
          });
        }}
        className="h-8 rounded-md border bg-background px-2 text-sm"
      >
        <option value="" disabled>
          Plan: {PLANS[plan].name}…
        </option>
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
