import Link from "next/link";
import { cn } from "@/lib/utils";

/** The HearthLive ember: a small flame with a warm glow. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-5", className)}>
      <defs>
        <linearGradient id="hl-ember" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ef4444" />
          <stop offset="0.6" stopColor="#f97316" />
          <stop offset="1" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path
        fill="url(#hl-ember)"
        d="M12 1.8c.9 3.1 4.9 5.6 4.9 10.6a4.9 4.9 0 0 1-9.8 0c0-2.4 1-4.1 2.4-5.4.1 1.7.9 2.9 2.1 3.4-.6-3.1-.3-5.9.4-8.6Z"
      />
      <path fill="#fde68a" fillOpacity=".9" d="M12 11.2c.4 1.3 2.1 2.3 2.1 4.3a2.1 2.1 0 0 1-4.2 0c0-1.1.5-1.9 1.1-2.5.1.6.4 1 .8 1.2-.1-1-.1-2 .2-3Z" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-1.5 font-semibold tracking-tight", className)}>
      <LogoMark />
      HearthLive
    </Link>
  );
}
