import { cn } from "@/lib/utils";

/** Friendly empty state: an ember icon chip, a short serif line and an optional action. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-2xl border border-dashed border-black/10 bg-[oklch(0.985_0.006_60)] px-6 py-12 text-center",
        className,
      )}
    >
      <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-live to-amber-500 text-white shadow-lg shadow-live/20">
        <Icon className="size-5" aria-hidden />
      </div>
      <div className="grid gap-1">
        <p className="font-serif text-2xl italic">{title}</p>
        {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
