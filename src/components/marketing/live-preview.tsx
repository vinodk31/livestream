"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, Link2, Lock } from "lucide-react";

const CHAT = [
  { name: "Grandma Asha", text: "Watching from Pune. She looks beautiful!" },
  { name: "Uncle Raj", text: "Sound is perfect here" },
  { name: "Meera", text: "Couldn't fly in, so glad we can see this" },
  { name: "Daniel", text: "Hello from Toronto!" },
  { name: "Aunty Kavya", text: "Here comes the bride" },
  { name: "Sam's mum", text: "Crying already" },
  { name: "Leo", text: "Joined from my phone, no app needed" },
];
const COLORS = ["text-rose-300", "text-amber-300", "text-sky-300", "text-emerald-300", "text-violet-300"];

type Msg = { id: number; name: string; text: string; color: string };
type FloatingHeart = { id: number; x: number; hue: string };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/**
 * Decorative mock of a live watch page for the landing hero: the viewer count drifts,
 * chat messages arrive and hearts float up. Hidden from assistive tech; static when the
 * visitor prefers reduced motion.
 */
export function LivePreview({ host }: { host: string }) {
  const reduced = useReducedMotion();
  const [viewers, setViewers] = useState(42);
  const [messages, setMessages] = useState<Msg[]>(() =>
    CHAT.slice(0, 2).map((m, i) => ({ id: i, ...m, color: COLORS[i % COLORS.length] })),
  );
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const next = useRef(2);

  useEffect(() => {
    if (reduced) return;
    const chat = setInterval(() => {
      const i = next.current++;
      const m = CHAT[i % CHAT.length];
      setMessages((list) => [...list, { id: i, ...m, color: COLORS[i % COLORS.length] }].slice(-3));
    }, 2600);
    const count = setInterval(() => {
      setViewers((v) => Math.max(36, Math.min(64, v + Math.round(Math.random() * 4 - 1.5))));
    }, 1800);
    const heart = setInterval(() => {
      const id = Date.now() + Math.random();
      const hue = ["text-rose-400", "text-live", "text-amber-300", "text-pink-300"][Math.floor(Math.random() * 4)];
      setHearts((h) => [...h.slice(-8), { id, x: Math.round(Math.random() * 28), hue }]);
      setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 2700);
    }, 900);
    return () => {
      clearInterval(chat);
      clearInterval(count);
      clearInterval(heart);
    };
  }, [reduced]);

  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none lg:max-w-none">
      {/* Glow behind the card */}
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-live/30 via-rose-500/10 to-amber-400/20 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/80 shadow-2xl shadow-black/50 ring-1 ring-white/5 backdrop-blur">
        {/* "Video" */}
        <div className="relative aspect-video overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,oklch(0.55_0.12_40)_0%,transparent_55%),radial-gradient(ellipse_at_80%_70%,oklch(0.45_0.14_350)_0%,transparent_60%),linear-gradient(160deg,oklch(0.3_0.04_30),oklch(0.16_0.02_20))]" />
          {/* Soft bokeh lights */}
          <div className="absolute top-[18%] left-[12%] size-16 rounded-full bg-amber-200/25 blur-xl" />
          <div className="absolute top-[30%] right-[16%] size-10 rounded-full bg-rose-200/25 blur-lg" />
          <div className="absolute bottom-[22%] left-[40%] size-24 rounded-full bg-orange-200/15 blur-2xl" />
          {/* Couple silhouette */}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1">
            <div className="h-[58%] w-[16%] rounded-t-[999px] bg-black/55" />
            <div className="h-[66%] w-[18%] rounded-t-[999px] bg-black/60" />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />

          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-live px-2 py-0.5 text-[11px] font-bold tracking-wide text-white">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/80 motion-reduce:animate-none" />
                <span className="relative inline-flex size-1.5 rounded-full bg-white" />
              </span>
              LIVE
            </span>
            <span className="rounded-md bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums backdrop-blur">
              {viewers} watching
            </span>
          </div>
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-black/50 px-2 py-0.5 text-[11px] text-white/90 backdrop-blur">
            <Lock className="size-3" /> Invite only
          </span>

          {/* Audio level */}
          <div className="il-eq absolute bottom-3 left-3 flex h-4 items-end gap-[3px]">
            {[0, 0.2, 0.45, 0.1, 0.3].map((d) => (
              <span key={d} className="block h-full w-[3px] rounded-full bg-white/85" style={{ animationDelay: `${d}s` }} />
            ))}
          </div>

          {/* Floating hearts */}
          <div className="absolute right-6 bottom-2 h-40 w-12">
            {hearts.map((h) => (
              <Heart
                key={h.id}
                className={`il-heart absolute bottom-0 size-5 fill-current ${h.hue}`}
                style={{ left: h.x }}
              />
            ))}
          </div>
        </div>

        {/* Below the video */}
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-medium text-white">Priya &amp; Sam&apos;s wedding</p>
              <p className="text-xs text-white/50">Started 12 minutes ago</p>
            </div>
            <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/70">HD · 0.4s delay</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-mono text-xs text-white/60">
            <Link2 className="size-3.5 shrink-0" />
            <span className="truncate">{host}/watch/priya-and-sam</span>
          </div>
          <div className="flex h-[4.75rem] flex-col justify-end gap-1.5 overflow-hidden text-[13px]">
            {messages.map((m) => (
              <p key={m.id} className="il-chat-in truncate">
                <span className={`font-semibold ${m.color}`}>{m.name}</span>{" "}
                <span className="text-white/75">{m.text}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
