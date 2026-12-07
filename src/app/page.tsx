import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import {
  CalendarClock,
  Check,
  Church,
  Clapperboard,
  GraduationCap,
  Heart,
  KeyRound,
  Link2,
  ListChecks,
  MessageSquare,
  MonitorSmartphone,
  Radio,
  Users,
  Video,
} from "lucide-react";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const USE_CASES = [
  {
    icon: Heart,
    title: "Family moments",
    body: "Weddings, birthdays, graduations and memorials. Send the link to grandparents abroad and they just tap to watch.",
  },
  {
    icon: Church,
    title: "Communities",
    body: "Services, club meetings and meetups. A regular link for your regulars, with a countdown before you start.",
  },
  {
    icon: GraduationCap,
    title: "Classes and teams",
    body: "Lessons, workshops and all-hands. Invite-only guest lists keep the room to the people you asked.",
  },
];

const STEPS = [
  { title: "Create a stream", body: "Give it a title, pick who can watch, and optionally schedule it." },
  { title: "Share one link", body: "Copy it, show the QR code, or email your guest list with calendar invites." },
  { title: "Go live", body: "Hit Go live from your browser, or connect OBS. Viewers join with one tap." },
];

const FEATURES = [
  { icon: Link2, title: "One link, instant viewing", body: "No account, no app, no sign-up for viewers. Works on any phone or laptop." },
  { icon: KeyRound, title: "Four privacy levels", body: "Public, unlisted, passcode-protected, or invite-only with personal links." },
  { icon: ListChecks, title: "Guest lists", body: "Paste names and emails, send personal links, and revoke any one of them." },
  { icon: CalendarClock, title: "Countdown and calendar", body: "Scheduled streams show a countdown and add to Google, Apple or Outlook." },
  { icon: Video, title: "Replays", body: "Record automatically and share the replay at the same link when you're done." },
  { icon: Users, title: "Co-hosts", body: "Invite up to ten co-hosts to run the stream with you from their own devices." },
  { icon: MessageSquare, title: "Live chat", body: "Viewers chat by name. Your messages are marked as the host." },
  { icon: Clapperboard, title: "OBS when you need it", body: "Go beyond the webcam with an RTMP URL and key for OBS or hardware encoders." },
  { icon: MonitorSmartphone, title: "Real-time delivery", body: "WebRTC keeps delay under a second, so you can react to your audience." },
];

const FAQ = [
  {
    q: "Do my viewers need an account?",
    a: "No. They open the link and watch. If your stream is passcode-protected they type the passcode; if it's invite-only they use the personal link you sent them.",
  },
  {
    q: "What do I need to go live?",
    a: "A recent version of Chrome, Edge, Safari or Firefox and a camera. Phones work too. If you already use OBS or an encoder, you can stream from that instead.",
  },
  {
    q: "How many people can watch?",
    a: `Up to ${PLANS.free.maxConcurrentViewers} at once on the free plan. Larger audiences will be part of a paid plan.`,
  },
  {
    q: "Is it really free?",
    a: "Yes, while we're in beta. If we introduce paid plans, existing streams keep working and we'll tell you before anything changes.",
  },
  {
    q: "Do you show ads or sell my data?",
    a: "No. There are no ads on your streams and we don't sell personal data. See the privacy policy for exactly what we store.",
  },
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const { deleted } = await searchParams;
  const free = PLANS.free;
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const host = new URL(siteUrl()).host;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: siteUrl(),
    description: SITE_DESCRIPTION,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any (web browser)",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex-1">
        {deleted === "1" && (
          <p role="status" className="mx-auto mt-4 max-w-3xl rounded-lg border bg-muted px-4 py-3 text-center text-sm">
            Your account and all its data have been deleted.
          </p>
        )}

        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div className="text-center lg:text-left">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-live" aria-hidden /> Free during beta
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Go live. Share a link. That&apos;s it.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-pretty text-muted-foreground lg:mx-0">
              Stream your wedding, service or class from your browser. Everyone you invite watches instantly
              on any device. No account, no app, no ads.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Button size="lg" variant="live" asChild>
                <Link href="/register">Start streaming free</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#how-it-works">See how it works</Link>
              </Button>
            </div>
          </div>
          <HeroPreview host={host} />
        </section>

        {/* Use cases */}
        <section aria-labelledby="use-cases" className="border-y bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
            <h2 id="use-cases" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
              For the moments that matter to your people
            </h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {USE_CASES.map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-xl border bg-card p-6">
                  <span className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-live/10 text-live">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-medium">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-heading" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:py-20">
          <h2 id="how-heading" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Live in under a minute
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-medium">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-4 pb-16 sm:pb-20">
          <h2 id="features-heading" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Everything a small live event needs
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border bg-card p-5">
                <Icon className="mb-3 size-5" aria-hidden />
                <h3 className="font-medium">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section aria-labelledby="pricing-heading" className="border-y bg-muted/40">
          <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-20">
            <h2 id="pricing-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Free while we&apos;re in beta
            </h2>
            <p className="mt-3 text-muted-foreground">No card needed. Every account gets:</p>
            <ul className="mx-auto mt-8 grid max-w-xl gap-3 text-left text-sm sm:grid-cols-2">
              {[
                `Up to ${free.maxConcurrentViewers} viewers at once`,
                `${free.monthlyStreamHours} hours of streaming a month`,
                `Replays kept for ${free.recordingRetentionDays} days`,
                `Guest lists of up to ${free.maxGuestsPerStream}`,
                `${free.maxCohostsPerStream} co-hosts per stream`,
                "No ads on your streams",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-live" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <Button size="lg" variant="live" asChild className="mt-10">
              <Link href="/register">Create your free account</Link>
            </Button>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-heading" className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
          <h2 id="faq-heading" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Questions
          </h2>
          <div className="mt-8 divide-y rounded-xl border">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
      <script
        type="application/ld+json"
        nonce={nonce}
        // JSON-LD for search engines; escape "<" so no value can close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}

/** Static illustration of a live stream page; decorative only. */
function HeroPreview({ host }: { host: string }) {
  return (
    <div aria-hidden className="mx-auto w-full max-w-md lg:max-w-none">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xl">
        <div className="relative aspect-video bg-gradient-to-br from-neutral-800 via-neutral-900 to-black">
          <div className="absolute inset-0 flex items-center justify-center">
            <Radio className="size-12 text-white/20" />
          </div>
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded bg-live px-2 py-0.5 text-xs font-bold text-white">
            <span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE
          </span>
          <span className="absolute top-3 right-3 rounded bg-black/60 px-2 py-0.5 text-xs text-white">24 watching</span>
        </div>
        <div className="space-y-3 p-4">
          <p className="font-medium">Priya &amp; Sam&apos;s wedding ceremony</p>
          <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
            <Link2 className="size-3.5 shrink-0" />
            <span className="truncate">{host}/watch/priya-and-sam</span>
          </div>
          <div className="space-y-1.5 text-sm">
            <p>
              <span className="font-semibold">Grandma Asha</span>{" "}
              <span className="text-muted-foreground">Watching from Pune, so happy! ❤️</span>
            </p>
            <p>
              <span className="font-semibold">Uncle Raj</span>{" "}
              <span className="text-muted-foreground">Sound is perfect</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
