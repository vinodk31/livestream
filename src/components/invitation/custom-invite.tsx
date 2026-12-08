"use client";

import { useId, useState } from "react";
import { ArrowRight, Mail, Palette, PenLine, Send, Sparkles, Undo2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  { icon: Palette, text: "Tell us your colours, photos and wording, or send a sample you love." },
  { icon: PenLine, text: "We design a one-of-a-kind card just for your event." },
  { icon: Send, text: "It's added to your event, ready to send with your guests' links." },
];

const CARD_TWINKLES = [
  "top-4 right-6 size-4",
  "top-12 right-20 size-2.5",
  "bottom-5 right-10 size-3",
  "bottom-10 right-[38%] size-2",
];
const ROW_TWINKLES = ["top-2 right-12 size-3", "bottom-2 right-20 size-2.5", "top-3 right-28 size-2"];

function Twinkles({ positions = CARD_TWINKLES }: { positions?: string[] }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {positions.map((pos, i) => (
        <Sparkles
          key={pos}
          className={cn("il-twinkle absolute text-amber-400", pos)}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

/**
 * Landing-page card: "Need a custom invite? We've got it." Tap to flip it over and see how it works.
 * The hidden face is `inert` so keyboard users only ever reach the visible side.
 */
export function CustomInviteFlipCard({ href }: { href: string | null }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="il-flip" data-flipped={flipped}>
      <div className="il-flip-inner">
        <button
          type="button"
          onClick={() => setFlipped(true)}
          inert={flipped}
          aria-label="Need a custom invite? We've got it. Show how it works"
          className="il-shimmer-border group relative flex flex-col justify-center overflow-hidden rounded-2xl p-6 text-left shadow-lg shadow-black/5 transition-shadow hover:shadow-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Twinkles />
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-live to-amber-500 text-white shadow-md transition-transform duration-300 group-hover:-rotate-12">
            <Wand2 className="size-5" aria-hidden />
          </span>
          <span className="mt-4 block text-lg font-semibold">Need a custom invite?</span>
          <span className="il-text-gradient block font-serif text-4xl italic">We&apos;ve got it.</span>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
            See how it works <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </button>
        <div
          inert={!flipped}
          className="il-flip-back il-shimmer-border relative grid content-start gap-4 rounded-2xl p-6 shadow-lg"
        >
          <p className="font-semibold">Your event, your design</p>
          <ol className="grid gap-3">
            {STEPS.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex items-start gap-3 text-sm leading-relaxed">
                <span className="relative mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Icon className="size-3.5" aria-hidden />
                  <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-live text-[10px] font-semibold text-white">
                    {i + 1}
                  </span>
                </span>
                {text}
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-2">
            {href ? (
              <Button asChild variant="live" className="rounded-full">
                <a href={href}>
                  <Mail aria-hidden /> Request a custom invite
                </a>
              </Button>
            ) : (
              <Button asChild variant="live" className="rounded-full">
                <a href="/register">
                  Start with a design <ArrowRight aria-hidden />
                </a>
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={() => setFlipped(false)}>
              <Undo2 aria-hidden /> Back
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Compact version under the design picker in the stream form. Expands in place. */
export function CustomInviteNudge({ href }: { href: string | null }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!href) return null;
  return (
    <div className="il-shimmer-border relative overflow-hidden rounded-xl [--il-shimmer-fill:var(--color-background)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group relative flex w-full items-center gap-3 px-3.5 py-3 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Twinkles positions={ROW_TWINKLES} />
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-live to-amber-500 text-white transition-transform duration-300 group-hover:-rotate-12">
          <Wand2 className="size-4" aria-hidden />
        </span>
        <span className="text-sm">
          <span className="font-semibold">Need a custom invite?</span>{" "}
          <span className="il-text-gradient font-serif text-base italic">We&apos;ve got it.</span>
        </span>
        <ArrowRight
          className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")}
          aria-hidden
        />
      </button>
      <div
        id={id}
        className={cn(
          "grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden" inert={!open}>
          <div className="grid gap-3 px-3.5 pb-3.5">
            <ol className="grid gap-2 sm:grid-cols-3">
              {STEPS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-2 rounded-lg bg-muted/60 p-2.5 text-xs leading-relaxed">
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-live" aria-hidden />
                  {text}
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="live" size="sm" className="rounded-full">
                <a href={href}>
                  <Mail aria-hidden /> Request a custom invite
                </a>
              </Button>
              <p className="text-xs text-muted-foreground">Pick any design for now. We&apos;ll reply by email to get started.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
