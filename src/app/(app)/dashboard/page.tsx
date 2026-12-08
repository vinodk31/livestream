import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CircleCheck, Clock, Eye, Plus, Radio, Users } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/app/empty-state";
import { StreamRow } from "@/components/streams/stream-row";
import { formatCount, formatDuration } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { sweepHostStale } from "@/server/streams/broadcast";
import { getDashboardStats, listStreams } from "@/server/streams/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const [user, params] = await Promise.all([requireUser("/dashboard"), searchParams]);
  await sweepHostStale(user.id, { ip: null, userAgent: null });
  const now = new Date();
  const [stats, recent] = await Promise.all([getDashboardStats(user.id, now), listStreams(user.id, { pageSize: 5 })]);
  const plan = PLANS[user.plan];
  const hoursUsed = stats.streamedSecondsThisMonth / 3600;
  const hasEverGoneLive = recent.items.some((s) => s.lastLiveAt != null);

  const steps = [
    { done: user.emailVerified, label: "Verify your email", hint: "Use the code in the banner above." },
    { done: stats.totalStreams > 0, label: "Create your first stream", hint: "Give it a title and choose who can watch." },
    { done: hasEverGoneLive, label: "Go live and share the link", hint: "Viewers just click. No sign-up." },
  ];
  const showChecklist = steps.some((s) => !s.done);

  return (
    <div className="grid gap-6">
      {params.verified === "1" && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription>Your email is verified. You&apos;re ready to go live.</AlertDescription>
        </Alert>
      )}

      {/* A small dark "hero", like the landing page, to welcome the host. */}
      <section className="il-enter relative isolate overflow-hidden rounded-3xl bg-neutral-950 px-6 py-8 text-white shadow-xl shadow-black/10 sm:px-10 sm:py-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-24 -left-16 size-80 rounded-full bg-live/35 blur-3xl" />
          <div className="absolute -right-10 -bottom-28 size-80 rounded-full bg-amber-500/25 blur-3xl" />
          <div className="il-grid absolute inset-0 opacity-70" />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="grid gap-2">
            <p className="text-xs font-semibold tracking-[0.2em] text-amber-300/90 uppercase">Your dashboard</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {params.welcome === "1" ? "Welcome" : "Welcome back"},{" "}
              <span className="il-text-gradient font-serif font-normal italic">{user.name.split(" ")[0]}</span>
            </h1>
            <p className="max-w-md text-white/70">
              {stats.liveNow > 0
                ? "You're live right now. Your guests are watching."
                : "Who are you bringing together next? Create a stream and share one link."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg" className="rounded-full bg-white text-neutral-950 hover:bg-white/90">
              <Link href="/streams/new">
                <Plus aria-hidden /> New stream
              </Link>
            </Button>
            {stats.totalStreams > 0 && (
              <Button asChild size="lg" variant="ghost" className="rounded-full text-white/85 hover:bg-white/10 hover:text-white">
                <Link href="/streams">My streams</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      {showChecklist && (
        <Card className="il-enter" style={{ "--i": 1 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Get started</CardTitle>
            <CardDescription>Three steps to your first live stream.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3 sm:grid-cols-3">
              {steps.map((step, i) => (
                <li
                  key={step.label}
                  className={cn(
                    "flex gap-3 rounded-xl border p-3.5",
                    step.done ? "bg-muted/60" : i === steps.findIndex((s) => !s.done) && "border-live/30 bg-live/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                      step.done
                        ? "border-success bg-success text-white"
                        : i === steps.findIndex((s) => !s.done) &&
                            "border-transparent bg-gradient-to-br from-live to-amber-500 text-white",
                    )}
                    aria-hidden
                  >
                    {step.done ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <div>
                    <p className={cn("text-sm font-medium", step.done && "text-muted-foreground line-through")}>
                      {step.label}
                      <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
                    </p>
                    {!step.done && <p className="text-xs text-muted-foreground">{step.hint}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      <section
        aria-label="Last 30 days"
        className="il-enter grid grid-cols-2 gap-4 lg:grid-cols-4"
        style={{ "--i": 2 } as React.CSSProperties}
      >
        <StatCard
          icon={Radio}
          label="Live now"
          value={String(stats.liveNow)}
          hint={`${stats.totalStreams} streams total`}
          live={stats.liveNow > 0}
        />
        <StatCard icon={Eye} label="Views" value={formatCount(stats.views30d)} hint="Last 30 days" />
        <StatCard icon={Clock} label="Watch time" value={formatDuration(stats.watchSeconds30d)} hint="Last 30 days" />
        <StatCard icon={Users} label="Peak viewers" value={formatCount(stats.peakViewers30d)} hint="Last 30 days" />
      </section>

      <div className="il-enter grid gap-6 lg:grid-cols-3" style={{ "--i": 3 } as React.CSSProperties}>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent streams</CardTitle>
            <CardDescription>Your latest activity.</CardDescription>
            {recent.total > 0 && (
              <CardAction>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/streams">
                    View all <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </CardAction>
            )}
          </CardHeader>
          <CardContent>
            {recent.items.length ? (
              <ul className="-mx-3 grid gap-1">
                {recent.items.map((s) => (
                  <StreamRow key={s.id} stream={s} now={now} />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Radio}
                title="Your first stream awaits"
                description="Create a stream to get a link you can share with family and friends."
                action={
                  <Button asChild size="sm" variant="live" className="rounded-full">
                    <Link href="/streams/new">
                      <Plus aria-hidden /> Create stream
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{plan.name} plan</CardTitle>
            <CardDescription>Usage this month</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="grid gap-2">
              <div className="flex justify-between text-sm">
                <span>Streaming time</span>
                <span className="text-muted-foreground">
                  {formatDuration(stats.streamedSecondsThisMonth)} / {plan.monthlyStreamHours}h
                </span>
              </div>
              <Progress value={(hoursUsed / plan.monthlyStreamHours) * 100} label="Streaming time used this month" />
            </div>
            <div className="grid gap-2">
              <div className="flex justify-between text-sm">
                <span>Streams</span>
                <span className="text-muted-foreground">
                  {stats.totalStreams} / {plan.maxStreams}
                </span>
              </div>
              <Progress value={(stats.totalStreams / plan.maxStreams) * 100} label="Streams created" />
            </div>
            <ul className="grid gap-1 text-sm text-muted-foreground">
              <li>Up to {plan.maxConcurrentViewers} viewers at once</li>
              <li>Recordings kept {plan.recordingRetentionDays} days</li>
              {user.planExpiresAt && <li>Plan runs until {user.planExpiresAt.toISOString().slice(0, 10)}</li>}
            </ul>
            {user.plan !== "plus" && (
              <Link href="/settings#plan" className="text-sm font-medium text-live underline-offset-4 hover:underline">
                {user.plan === "free" ? "Need more viewers or email invites? See plans" : "Want to download recordings? See Plus"}{" "}
                →
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  live,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
  live?: boolean;
}) {
  return (
    <Card className="gap-3 py-5 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
      <CardHeader className="px-5">
        <CardDescription className="flex items-center gap-2.5">
          <span className={cn("grid size-8 place-items-center rounded-lg", live ? "bg-live text-white" : "bg-live/10 text-live")}>
            <Icon className="size-4" aria-hidden />
          </span>
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-5">
        <p className={cn("text-3xl font-semibold tracking-tight tabular-nums", live && "text-live")}>{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
