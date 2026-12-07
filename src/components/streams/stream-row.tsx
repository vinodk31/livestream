import Link from "next/link";
import { Eye, Radio } from "lucide-react";
import { formatCount, formatRelative } from "@/lib/format";
import type { StreamListItem } from "@/server/streams/queries";
import { cn } from "@/lib/utils";
import { PrivacyBadge, StatusBadge } from "./stream-badges";

export function StreamThumb({ title, url, className }: { title: string; url: string | null; className?: string }) {
  return (
    <div className={cn("relative aspect-video w-28 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/5 sm:w-36", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-uploaded thumbnails (module 4)
        <img
          src={url}
          alt=""
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : (
        // Branded fallback: the ember gradient from the logo, with the title's first letter.
        <div
          aria-hidden
          className="flex size-full items-center justify-center bg-neutral-950 bg-[radial-gradient(90%_120%_at_20%_100%,oklch(0.63_0.24_29/0.9),transparent_60%),radial-gradient(80%_100%_at_90%_10%,oklch(0.8_0.15_70/0.7),transparent_60%)] font-serif text-3xl text-white/90 italic transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        >
          {title.trim().charAt(0).toUpperCase() || "•"}
        </div>
      )}
    </div>
  );
}

export function StreamRow({ stream, now }: { stream: StreamListItem; now: Date }) {
  const when =
    stream.status === "live"
      ? "Live now"
      : stream.scheduledAt && stream.scheduledAt > now
        ? `Starts ${formatRelative(stream.scheduledAt, now)}`
        : stream.lastLiveAt
          ? `Last live ${formatRelative(stream.lastLiveAt, now)}`
          : `Created ${formatRelative(stream.createdAt, now)}`;
  return (
    <li>
      <Link
        href={`/streams/${stream.id}`}
        className="group flex items-center gap-4 rounded-xl p-3 transition-colors hover:bg-accent/70 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <StreamThumb title={stream.title} url={stream.thumbnailUrl} />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <p className="truncate font-medium transition-colors group-hover:text-live">{stream.title}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={stream.status} disabled={stream.disabled} />
            <PrivacyBadge privacy={stream.privacy} />
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{when}</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3" aria-hidden /> {formatCount(stream.totalViews)} views
            </span>
            {stream.broadcasts > 1 && (
              <span className="inline-flex items-center gap-1">
                <Radio className="size-3" aria-hidden /> {stream.broadcasts} broadcasts
              </span>
            )}
          </p>
        </div>
      </Link>
    </li>
  );
}
