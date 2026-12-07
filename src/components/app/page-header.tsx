import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** Page title block shared by the signed-in pages: optional back link, kicker, title, blurb and actions. */
export function PageHeader({
  kicker,
  title,
  description,
  actions,
  back,
  className,
}: {
  kicker?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("il-enter grid gap-4", className)}>
      {back && (
        <Link
          href={back.href}
          className="inline-flex w-fit items-center gap-1.5 rounded-full text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid min-w-0 gap-1.5">
          {kicker && <p className="text-xs font-semibold tracking-[0.18em] text-live uppercase">{kicker}</p>}
          <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{title}</h1>
          {description && <div className="text-muted-foreground">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Serif italic accent word in a title, like the landing page headline. */
export function Accent({ children }: { children: React.ReactNode }) {
  return <span className="font-serif font-normal italic">{children}</span>;
}
