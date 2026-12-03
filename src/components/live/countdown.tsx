"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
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
  const local = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" }).format(new Date(target));
  return (
    <div className="grid justify-items-center gap-2" aria-live="off">
      <p className="text-sm text-white/70">{local}</p>
      {left > 0 ? (
        <div className="flex gap-3 font-mono text-3xl font-semibold tabular-nums sm:text-4xl" role="timer" aria-label="Time until the stream starts">
          {d > 0 && <span>{d}d</span>}
          <span>{String(h).padStart(2, "0")}h</span>
          <span>{String(m).padStart(2, "0")}m</span>
          <span>{String(s).padStart(2, "0")}s</span>
        </div>
      ) : (
        <p className="text-lg font-medium">Starting soon…</p>
      )}
    </div>
  );
}
