"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="grid w-16 justify-items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.06] py-3 backdrop-blur sm:w-20 sm:py-4">
      <span className="font-mono text-2xl font-semibold tabular-nums sm:text-4xl">{String(value).padStart(2, "0")}</span>
      <span className="text-[10px] font-medium tracking-[0.18em] text-white/50 uppercase">{label}</span>
    </div>
  );
}

/** Live countdown to a scheduled start, plus the start time in the viewer's own time zone. */
export function Countdown({ startsAt }: { startsAt: string }) {
  const target = new Date(startsAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = target - now;
  const { d, h, m, s } = parts(left);
  const local = new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(target));
  return (
    <div className="grid justify-items-center gap-3" aria-live="off">
      {left > 0 ? (
        <div className="flex gap-2 sm:gap-3" role="timer" aria-label="Time until the stream starts">
          {d > 0 && <Unit value={d} label={d === 1 ? "day" : "days"} />}
          <Unit value={h} label="hrs" />
          <Unit value={m} label="min" />
          <Unit value={s} label="sec" />
        </div>
      ) : (
        <p className="font-serif text-3xl italic">Starting any moment…</p>
      )}
      <p className="text-sm text-white/70">{local}</p>
    </div>
  );
}
