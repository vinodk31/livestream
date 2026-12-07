import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CircleCheck, Plus, Radio, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Accent, PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { StreamRow } from "@/components/streams/stream-row";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { sweepHostStale } from "@/server/streams/broadcast";
import { listStreams, type StreamStatusFilter } from "@/server/streams/queries";
import { listSharedStreams } from "@/server/invites/service";
import { PrivacyBadge, StatusBadge } from "@/components/streams/stream-badges";

export const metadata: Metadata = { title: "My Streams" };

const FILTERS: { value: StreamStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "idle", label: "Ready" },
  { value: "ended", label: "Ended" },
];

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function StreamsPage({ searchParams }: PageProps<"/streams">) {
  const [user, params] = await Promise.all([requireUser("/streams"), searchParams]);
  const statusParam = one(params.status);
  const status: StreamStatusFilter = FILTERS.some((f) => f.value === statusParam) ? (statusParam as StreamStatusFilter) : "all";
  const query = (one(params.q) ?? "").slice(0, 100);
  const page = Number.parseInt(one(params.page) ?? "1", 10) || 1;

  await sweepHostStale(user.id, { ip: null, userAgent: null });
  const now = new Date();
  const [result, shared] = await Promise.all([listStreams(user.id, { status, query, page }), listSharedStreams(user.id)]);
  const filtered = status !== "all" || query !== "";

  const href = (next: { status?: StreamStatusFilter; page?: number }) => {
    const sp = new URLSearchParams();
    const s = next.status ?? status;
    if (s !== "all") sp.set("status", s);
    if (query) sp.set("q", query);
    if (next.page && next.page > 1) sp.set("page", String(next.page));
    const qs = sp.toString();
    return qs ? `/streams?${qs}` : "/streams";
  };

  return (
    <div className="grid gap-6">
      {one(params.deleted) === "1" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>Stream deleted.</AlertDescription>
        </Alert>
      )}
      <PageHeader
        title={
          <>
            My <Accent>streams</Accent>
          </>
        }
        description={
          <>
            {result.total} {result.total === 1 ? "stream" : "streams"}
            {filtered ? " matching" : ""}
          </>
        }
        actions={
          <Button asChild variant="live" className="rounded-full">
            <Link href="/streams/new">
              <Plus aria-hidden /> New stream
            </Link>
          </Button>
        }
      />

      <div
        className="il-enter flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        style={{ "--i": 1 } as React.CSSProperties}
      >
        <nav
          aria-label="Filter by status"
          className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-black/[0.06] bg-white p-1 text-sm shadow-xs"
        >
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={href({ status: f.value, page: 1 })}
              aria-current={status === f.value ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1 whitespace-nowrap transition-colors",
                status === f.value
                  ? "bg-neutral-900 font-medium text-white"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form role="search" action="/streams" className="relative sm:w-72">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <label htmlFor="stream-search" className="sr-only">
            Search streams
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="stream-search"
            name="q"
            type="search"
            placeholder="Search by title"
            defaultValue={query}
            className="rounded-full bg-white pl-9"
          />
        </form>
      </div>

      <Card className="il-enter py-3" style={{ "--i": 2 } as React.CSSProperties}>
        <CardContent className="px-3">
          {result.items.length ? (
            <ul className="grid gap-1">
              {result.items.map((s) => (
                <StreamRow key={s.id} stream={s} now={now} />
              ))}
            </ul>
          ) : filtered ? (
            <EmptyState
              icon={Search}
              title="Nothing matches that"
              description="Try another word, or clear the filters to see every stream."
              className="border-0"
              action={
                <Button variant="outline" size="sm" asChild className="rounded-full">
                  <Link href="/streams">Clear filters</Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Radio}
              title="Your first stream awaits"
              description="Create a stream to get a link you can share. Guests just click and watch."
              className="border-0"
              action={
                <Button size="sm" variant="live" asChild className="rounded-full">
                  <Link href="/streams/new">
                    <Plus aria-hidden /> Create stream
                  </Link>
                </Button>
              }
            />
          )}
        </CardContent>
      </Card>

      {shared.length > 0 && (
        <section aria-labelledby="shared-heading" className="grid gap-3">
          <h2 id="shared-heading" className="text-lg font-semibold">
            Shared with you
          </h2>
          <Card className="py-2">
            <CardContent className="px-0">
              <ul className="divide-y">
                {shared.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/streams/${s.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-accent/70"
                    >
                      <span className="grid gap-0.5">
                        <span className="font-medium">{s.title}</span>
                        <span className="text-xs text-muted-foreground">Co-host · owned by {s.ownerName}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <StatusBadge status={s.status} />
                        <PrivacyBadge privacy={s.privacy} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>
      )}

      {result.pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
          <Button variant="outline" size="sm" asChild className={cn(result.page <= 1 && "pointer-events-none opacity-50")}>
            <Link href={href({ page: result.page - 1 })} aria-disabled={result.page <= 1}>
              <ChevronLeft aria-hidden /> Previous
            </Link>
          </Button>
          <span className="text-muted-foreground">
            Page {result.page} of {result.pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            asChild
            className={cn(result.page >= result.pageCount && "pointer-events-none opacity-50")}
          >
            <Link href={href({ page: result.page + 1 })} aria-disabled={result.page >= result.pageCount}>
              Next <ChevronRight aria-hidden />
            </Link>
          </Button>
        </nav>
      )}
    </div>
  );
}
