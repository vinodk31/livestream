"use client";

import { useEffect, useState } from "react";
import { INVITE_THEMES, type InviteThemeId } from "@/lib/invite-themes";
import { cn } from "@/lib/utils";
import { InvitationCard } from "./invitation-card";

const SAMPLES: Record<InviteThemeId, { title: string; hostName: string; when: string }> = {
  wedding: { title: "Meera & Daniel", hostName: "The Rao & Miller families", when: "Saturday, June 13 · 5:00 PM" },
  birthday: { title: "Grandpa's 80th", hostName: "The Kumar family", when: "Sunday, March 8 · 4:00 PM" },
  classic: { title: "Asha's Graduation", hostName: "Priya Kumar", when: "Friday, May 22 · 10:00 AM" },
  memorial: { title: "Celebrating Rose", hostName: "Her children and grandchildren", when: "Thursday, April 2 · 11:00 AM" },
  service: { title: "Christmas Eve Service", hostName: "St. Mark's Community", when: "Thursday, December 24 · 7:00 PM" },
};
const ORDER: InviteThemeId[] = ["wedding", "birthday", "classic", "memorial", "service"];

/**
 * A fanned stack of real invitation cards. It shuffles on its own until the visitor picks a design
 * (or hovers), and stays still for reduced motion.
 */
export function InvitationDeck() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = ORDER.length;

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((a) => (a + 1) % n), 3200);
    return () => clearInterval(t);
  }, [paused, n]);

  const pick = (i: number) => {
    setActive(i);
    setPaused(true);
  };

  return (
    <div className="grid gap-8" onMouseEnter={() => setPaused(true)} onFocusCapture={() => setPaused(true)}>
      <div className="relative mx-auto h-[600px] w-full max-w-[460px] [--fan:22px] sm:h-[620px] sm:[--fan:46px]" aria-hidden>
        {ORDER.map((id, i) => {
          let o = (i - active + n) % n;
          if (o > n / 2) o -= n; // -2..2 around the front card
          const d = Math.abs(o);
          return (
            <div
              key={id}
              onClick={() => pick(i)}
              className={cn(
                "il-deck-card absolute top-0 left-1/2 -ml-[140px] w-[280px] sm:-ml-[150px] sm:w-[300px]",
                o === 0 ? "cursor-default" : "cursor-pointer hover:brightness-105",
              )}
              style={{
                transform: `translateX(calc(var(--fan) * ${o})) translateY(${d * 16}px) rotate(${o * 6}deg) scale(${1 - d * 0.07})`,
                zIndex: 10 - d,
                filter: d ? `saturate(${1 - d * 0.15}) brightness(${1 - d * 0.06})` : undefined,
              }}
            >
              <InvitationCard
                theme={id}
                message={null}
                {...SAMPLES[id]}
                className="shadow-xl shadow-black/25 [&>div]:min-h-[540px]"
              />
            </div>
          );
        })}
      </div>
      <div role="group" aria-label="Invitation designs" className="flex flex-wrap justify-center gap-2">
        {ORDER.map((id, i) => {
          const t = INVITE_THEMES[id];
          const on = i === active;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => pick(i)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                on ? "border-foreground bg-foreground text-background" : "bg-background hover:bg-muted",
              )}
            >
              <span className="size-3 rounded-full ring-1 ring-black/10" style={{ background: t.accent }} aria-hidden />
              {t.label}
              <span className={cn("text-xs", on ? "text-background/70" : "text-muted-foreground")}>{t.occasion}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
