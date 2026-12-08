import { MapPin } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { inviteTheme, type InviteTheme } from "@/lib/invite-themes";
import { cn } from "@/lib/utils";

export type InvitationCardProps = {
  theme: string;
  title: string;
  hostName: string;
  /** Pre-formatted date and time, or null if not scheduled yet. */
  when: string | null;
  message: string | null;
  /** Personal greeting ("Dear Grandma,") for guests with their own link. */
  guestName?: string | null;
  coverUrl?: string | null;
  /** In-person guests see where to go instead of "Watch live". */
  inPerson?: boolean;
  venue?: string | null;
  className?: string;
};

/** Line-art decoration at the top of the card, one per theme. */
function Ornament({ theme }: { theme: InviteTheme }) {
  const c = theme.accent;
  switch (theme.ornament) {
    case "botanical":
      return (
        <svg viewBox="0 0 240 48" className="h-10 w-48" fill="none" stroke={c} strokeWidth="1.2" aria-hidden>
          <path d="M120 40c-30-2-62-14-92-34M120 40c30-2 62-14 92-34" />
          {[0.2, 0.38, 0.56, 0.74].map((t, i) => {
            const x = 120 - 92 * t;
            const y = 40 - 34 * t * t - 4;
            return (
              <g key={i}>
                <ellipse cx={x} cy={y - 6} rx="7" ry="3" transform={`rotate(-35 ${x} ${y - 6})`} />
                <ellipse cx={240 - x} cy={y - 6} rx="7" ry="3" transform={`rotate(35 ${240 - x} ${y - 6})`} />
                <ellipse cx={x + 4} cy={y + 4} rx="6" ry="2.6" transform={`rotate(25 ${x + 4} ${y + 4})`} />
                <ellipse cx={236 - x} cy={y + 4} rx="6" ry="2.6" transform={`rotate(-25 ${236 - x} ${y + 4})`} />
              </g>
            );
          })}
          <circle cx="120" cy="40" r="3" fill={c} />
        </svg>
      );
    case "confetti": {
      const colors = [theme.accent, "#f59e0b", "#7c3aed", "#10b981", "#3b82f6"];
      const bits = [
        [18, 10, 20], [42, 28, -30], [70, 8, 45], [98, 32, 10], [126, 12, -20], [152, 30, 60], [180, 6, -45], [204, 26, 30], [228, 12, 15],
      ];
      return (
        <svg viewBox="0 0 240 44" className="h-10 w-52" aria-hidden>
          {bits.map(([x, y, r], i) =>
            i % 3 === 0 ? (
              <circle key={i} cx={x} cy={y} r="3.5" fill={colors[i % colors.length]} />
            ) : (
              <rect key={i} x={x! - 6} y={y! - 2} width="12" height="4" rx="2" fill={colors[i % colors.length]} transform={`rotate(${r} ${x} ${y})`} />
            ),
          )}
        </svg>
      );
    }
    case "olive":
      return (
        <svg viewBox="0 0 200 40" className="h-9 w-44" fill="none" stroke={c} strokeWidth="1.2" aria-hidden>
          <path d="M20 30c50-16 110-16 160-2" />
          {[40, 64, 88, 112, 136, 160].map((x, i) => (
            <g key={x}>
              <ellipse cx={x} cy={22 - (i % 2) * 2} rx="8" ry="3" transform={`rotate(-28 ${x} ${22 - (i % 2) * 2})`} />
              <ellipse cx={x + 8} cy={31} rx="7" ry="2.6" transform={`rotate(24 ${x + 8} 31)`} />
            </g>
          ))}
          <circle cx="104" cy="16" r="2.6" fill={c} stroke="none" />
          <circle cx="150" cy="19" r="2.4" fill={c} stroke="none" />
        </svg>
      );
    case "rays":
      return (
        <svg viewBox="0 0 200 52" className="h-11 w-44" fill="none" stroke={c} strokeWidth="1.2" aria-hidden>
          {Array.from({ length: 13 }, (_, i) => {
            const a = Math.PI * (i / 12);
            const x1 = 100 - Math.cos(a) * 22;
            const y1 = 48 - Math.sin(a) * 22;
            const x2 = 100 - Math.cos(a) * (i % 2 ? 38 : 46);
            const y2 = 48 - Math.sin(a) * (i % 2 ? 38 : 46);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
          <path d="M82 48a18 18 0 0 1 36 0" />
          <line x1="40" y1="48" x2="160" y2="48" />
        </svg>
      );
    default:
      return <LogoMark className="size-9" />;
  }
}

/**
 * The invitation itself: a paper card in the chosen design. Pure markup, so it renders on the
 * server (guest page) and in the browser (host's live preview) alike.
 */
export function InvitationCard({
  theme: themeId,
  title,
  hostName,
  when,
  message,
  guestName,
  coverUrl,
  inPerson,
  venue,
  className,
}: InvitationCardProps) {
  const theme = inviteTheme(themeId);
  return (
    <article
      aria-label={`Invitation: ${title}`}
      className={cn("relative w-full overflow-hidden rounded-[22px] p-3 shadow-2xl shadow-black/40", className)}
      style={{ background: theme.paper, color: theme.ink }}
    >
      {/* Double hairline border, like a printed card. */}
      <div className="relative flex min-h-[460px] flex-col items-center rounded-[14px] px-6 py-8 text-center sm:px-9" style={{ border: `1px solid ${theme.accent}55` }}>
        <div className="pointer-events-none absolute inset-1.5 rounded-[10px]" style={{ border: `1px solid ${theme.accent}30` }} aria-hidden />
        <Ornament theme={theme} />
        {guestName && (
          <p className="mt-4 font-serif text-xl italic" style={{ color: theme.muted }}>
            Dear {guestName},
          </p>
        )}
        <p className="mt-4 text-[11px] font-semibold tracking-[0.28em] uppercase" style={{ color: theme.accent }}>
          {theme.kicker}
        </p>
        {coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- host-uploaded cover photo
          <img
            src={coverUrl}
            alt=""
            className="mt-5 aspect-square w-28 rounded-full object-cover"
            style={{ boxShadow: `0 0 0 3px ${theme.paper}, 0 0 0 4px ${theme.accent}66` }}
          />
        )}
        <h2 className="mt-4 font-serif text-4xl leading-[1.05] break-words sm:text-[2.75rem]">{title}</h2>
        <p className="mt-3 text-sm" style={{ color: theme.muted }}>
          Hosted by {hostName}
        </p>
        <div className="my-5 flex items-center gap-3" aria-hidden>
          <span className="h-px w-10" style={{ background: `${theme.accent}80` }} />
          <span className="size-1.5 rotate-45" style={{ background: theme.accent }} />
          <span className="h-px w-10" style={{ background: `${theme.accent}80` }} />
        </div>
        <p className="text-xs font-semibold tracking-[0.18em] uppercase">{when ?? "Date to be announced"}</p>
        <p className="mt-4 max-w-xs font-serif text-lg leading-snug italic" style={{ color: theme.ink }}>
          {message?.trim() || theme.defaultMessage}
        </p>
        {inPerson ? (
          <p className="mt-auto inline-flex max-w-xs items-start gap-1.5 pt-7 text-sm font-medium" style={{ color: theme.ink }}>
            <MapPin className="mt-0.5 size-4 shrink-0" style={{ color: theme.accent }} aria-hidden />
            <span className="break-words">{venue?.trim() || "Venue to be announced"}</span>
          </p>
        ) : (
          <p className="mt-auto inline-flex items-center gap-1.5 pt-7 text-[11px] tracking-[0.16em] uppercase" style={{ color: theme.muted }}>
            <LogoMark className="size-3.5" /> Watch live on HearthLive
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * The card arriving in an envelope: the flap opens, the card slides out and the envelope
 * drops away. CSS only, and skipped entirely under prefers-reduced-motion.
 */
export function InvitationReveal({ theme: themeId, children }: { theme: string; children: React.ReactNode }) {
  const theme = inviteTheme(themeId);
  const vars = { "--env": theme.envelope, "--liner": theme.liner } as React.CSSProperties;
  return (
    <div className="il-envelope relative isolate" style={vars}>
      <div className="il-env-card relative">{children}</div>
      <div className="il-env-back" aria-hidden />
      <div className="il-env-front" aria-hidden />
      <div className="il-env-flap" aria-hidden />
    </div>
  );
}
