import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  BookOpen,
  Briefcase,
  CalendarClock,
  Cake,
  Check,
  Church,
  Clapperboard,
  Flower2,
  GraduationCap,
  Heart,
  KeyRound,
  Mail,
  MessageSquare,
  Music,
  PartyPopper,
  Radio,
  Share2,
  Smartphone,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { LivePreview } from "@/components/marketing/live-preview";
import { CustomInviteFlipCard } from "@/components/invitation/custom-invite";
import { InvitationDeck } from "@/components/invitation/invitation-deck";
import { customInviteHref } from "@/lib/custom-invite";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";
import { SITE_DESCRIPTION, SITE_NAME, legalDetails, siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Stagger index for il-enter / il-reveal animations. */
const stagger = (i: number) => ({ "--i": i }) as React.CSSProperties;

const OCCASIONS = [
  { icon: Heart, label: "Weddings" },
  { icon: Cake, label: "Birthdays" },
  { icon: Church, label: "Sunday service" },
  { icon: GraduationCap, label: "Graduations" },
  { icon: Music, label: "Recitals" },
  { icon: Flower2, label: "Memorials" },
  { icon: Baby, label: "Baby showers" },
  { icon: BookOpen, label: "Book clubs" },
  { icon: Briefcase, label: "All-hands" },
  { icon: Sparkles, label: "Workshops" },
  { icon: PartyPopper, label: "Reunions" },
  { icon: Users, label: "Community meetups" },
];

const USE_CASES = [
  {
    icon: Heart,
    title: "Family moments",
    body: "Weddings, birthdays, graduations and memorials. Grandparents abroad tap the link and they're there.",
    tint: "from-rose-200 via-orange-100 to-amber-100",
    accent: "bg-rose-500",
  },
  {
    icon: Church,
    title: "Communities",
    body: "Services, club meetings and meetups. A regular link for your regulars, with a countdown before you begin.",
    tint: "from-amber-100 via-yellow-50 to-lime-100",
    accent: "bg-amber-500",
  },
  {
    icon: GraduationCap,
    title: "Classes and teams",
    body: "Lessons, workshops and all-hands. Invite-only guest lists keep the room to the people you asked.",
    tint: "from-sky-100 via-indigo-50 to-violet-100",
    accent: "bg-indigo-500",
  },
];

const STEPS = [
  { icon: Radio, title: "Create a stream", body: "Name it, choose who can watch, and schedule it if you like." },
  { icon: Share2, title: "Share one link", body: "Copy it, show the QR code, or email your guest list with calendar invites." },
  { icon: Video, title: "Go live", body: "Press Go live in your browser, or connect OBS. Viewers join with one tap." },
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
    <div className="flex min-h-svh flex-col bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SiteHeader tone="dark" />
      <main id="main" className="flex-1">
        {deleted === "1" && (
          <p role="status" className="bg-neutral-950 px-4 py-3 text-center text-sm text-white/80">
            Your account and all its data have been deleted.
          </p>
        )}

        {/* ---------- Hero ---------- */}
        <section className="relative isolate overflow-hidden bg-neutral-950 text-white">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="il-aurora top-[-20%] left-[-10%] size-[38rem] bg-live/35" />
            <div className="il-aurora top-[10%] right-[-15%] size-[34rem] bg-amber-500/20 [animation-delay:-7s]" />
            <div className="il-aurora bottom-[-30%] left-[30%] size-[30rem] bg-fuchsia-600/20 [animation-delay:-14s]" />
            <div className="il-grid absolute inset-0" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-16 pb-20 sm:pt-24 sm:pb-28 lg:grid-cols-[1.05fr_1fr]">
            <div className="text-center lg:text-left">
              <p
                className="il-enter mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80 backdrop-blur"
                style={stagger(0)}
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-live opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-live" />
                </span>
                Free during beta · no card needed
              </p>
              <h1
                className="il-enter text-[2.75rem] leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl"
                style={stagger(1)}
              >
                Go live. Share a link.{" "}
                <span className="il-text-gradient font-serif font-normal italic">Everyone&apos;s there.</span>
              </h1>
              <p
                className="il-enter mx-auto mt-6 max-w-xl text-lg text-pretty text-white/70 lg:mx-0"
                style={stagger(2)}
              >
                Stream your wedding, service or class straight from your browser. The people you invite watch
                instantly on any phone or laptop. No account, no app, no ads.
              </p>
              <div
                className="il-enter mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
                style={stagger(3)}
              >
                <Button
                  size="lg"
                  variant="live"
                  asChild
                  className="group h-12 w-full px-7 text-base shadow-[0_0_40px_-8px] shadow-live/70 sm:w-auto"
                >
                  <Link href="/register">
                    Start streaming free
                    <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="ghost"
                  asChild
                  className="h-12 w-full border border-white/15 px-7 text-base text-white hover:bg-white/10 hover:text-white sm:w-auto"
                >
                  <Link href="#how-it-works">See how it works</Link>
                </Button>
              </div>
              <ul
                className="il-enter mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/60 lg:justify-start"
                style={stagger(4)}
              >
                {["No app for viewers", "Works on any phone", "Replays included"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="size-4 text-live" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="il-enter" style={stagger(2)}>
              <LivePreview host={host} />
            </div>
          </div>

          {/* Occasions marquee */}
          <div className="il-marquee-wrap relative border-t border-white/10 py-5 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <ul aria-label="Made for" className="il-marquee flex w-max gap-3">
              {[...OCCASIONS, ...OCCASIONS].map(({ icon: Icon, label }, i) => (
                <li
                  key={`${label}-${i}`}
                  aria-hidden={i >= OCCASIONS.length || undefined}
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm whitespace-nowrap text-white/70"
                >
                  <Icon className="size-4 text-white/50" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Use cases ---------- */}
        <section aria-labelledby="use-cases" className="relative">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
            <div className="il-reveal mx-auto max-w-2xl text-center">
              <p className="text-sm font-medium text-live">Who it&apos;s for</p>
              <h2 id="use-cases" className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
                For everyone who couldn&apos;t be <span className="font-serif font-normal italic">in the room</span>
              </h2>
            </div>
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {USE_CASES.map(({ icon: Icon, title, body, tint, accent }, i) => (
                <article
                  key={title}
                  className="il-reveal group relative overflow-hidden rounded-2xl border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5 motion-reduce:hover:translate-y-0"
                  style={stagger(i)}
                >
                  <div className={cn("relative h-36 overflow-hidden bg-gradient-to-br", tint)}>
                    <div className="absolute -right-6 -bottom-10 size-40 rounded-full bg-white/50 blur-2xl transition-transform duration-500 group-hover:scale-125" />
                    <span
                      className={cn(
                        "absolute bottom-5 left-5 inline-flex size-12 items-center justify-center rounded-xl text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6",
                        accent,
                      )}
                    >
                      <Icon className="size-6" aria-hidden />
                    </span>
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Invitations ---------- */}
        <section
          id="invitations"
          aria-labelledby="invitations-heading"
          className="scroll-mt-16 overflow-hidden border-t bg-[oklch(0.985_0.006_60)]"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:py-28 lg:grid-cols-[1fr_1.1fr]">
            <div className="il-reveal grid gap-6">
              <p className="text-sm font-medium text-live">Invitations</p>
              <h2 id="invitations-heading" className="-mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
                Invite them like it&apos;s <span className="font-serif font-normal italic">in person</span>
              </h2>
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
                Pick a card, add your words and send each guest their own link. It opens like an envelope, they RSVP in a tap, and
                on the day the same link plays your stream.
              </p>
              <ul className="grid gap-2 text-sm">
                {[
                  "Five designs for weddings, birthdays, memorials and services",
                  "RSVPs, headcount and notes in one list",
                  "Send by email or WhatsApp",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="size-4 text-live" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
              <div className="max-w-md">
                <CustomInviteFlipCard href={customInviteHref(legalDetails().email)} />
              </div>
            </div>
            <div className="il-reveal" style={stagger(1)}>
              <InvitationDeck />
            </div>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="scroll-mt-16 border-y bg-[oklch(0.985_0.006_60)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
            <div className="il-reveal mx-auto max-w-2xl text-center">
              <p className="text-sm font-medium text-live">How it works</p>
              <h2 id="how-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
                Live in under a minute
              </h2>
            </div>
            <div className="relative mt-16">
              <div
                aria-hidden
                className="il-draw absolute top-7 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-live/60 via-amber-400/60 to-live/60 md:block"
              />
              <ol className="relative grid gap-10 md:grid-cols-3 md:gap-6">
                {STEPS.map(({ icon: Icon, title, body }, i) => (
                  <li key={title} className="il-reveal flex flex-col items-center text-center" style={stagger(i)}>
                    <span className="relative flex size-14 items-center justify-center rounded-2xl bg-neutral-950 text-white shadow-lg ring-8 ring-[oklch(0.985_0.006_60)]">
                      <Icon className="size-6" aria-hidden />
                      <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-live text-xs font-semibold">
                        {i + 1}
                      </span>
                    </span>
                    <h3 className="mt-6 text-lg font-semibold">{title}</h3>
                    <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">{body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ---------- Features (bento) ---------- */}
        <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <div className="il-reveal mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-live">Features</p>
            <h2 id="features-heading" className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              Everything a small live event needs.{" "}
              <span className="font-serif font-normal text-muted-foreground italic">Nothing it doesn&apos;t.</span>
            </h2>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-6">
            <BentoCard className="md:col-span-4" i={0}>
              <BentoTitle icon={KeyRound} title="Four ways to keep it private">
                Public, unlisted, passcode-protected, or invite-only with a personal link for each guest that you
                can revoke any time.
              </BentoTitle>
              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  ["Public", "bg-emerald-500"],
                  ["Unlisted", "bg-sky-500"],
                  ["Passcode", "bg-amber-500"],
                  ["Invite only", "bg-live"],
                ].map(([label, dot], i) => (
                  <span
                    key={label}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-sm transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0",
                      i === 3 && "border-live/40 bg-live/5",
                    )}
                    style={{ transitionDelay: `${i * 40}ms` }}
                  >
                    <span className={cn("size-2 rounded-full", dot)} aria-hidden />
                    {label}
                  </span>
                ))}
              </div>
            </BentoCard>

            <BentoCard className="md:col-span-2" i={1} dark>
              <BentoTitle icon={Smartphone} title="One tap to watch" dark>
                No account, no app, no download. It opens in the browser they already have.
              </BentoTitle>
              <p className="mt-5 font-serif text-6xl leading-none text-white italic">0</p>
              <p className="mt-1 text-sm text-white/60">apps for your viewers to install</p>
            </BentoCard>

            <BentoCard className="md:col-span-2" i={0}>
              <BentoTitle icon={Mail} title="Guest lists">
                Paste names and emails. Everyone gets a personal link and a calendar invite.
              </BentoTitle>
              <ul className="mt-5 space-y-2 text-sm">
                {[
                  ["AM", "Asha Mehta", "Watching", "text-emerald-700"],
                  ["RK", "Raj Kapoor", "Opened", "text-sky-700"],
                  ["MS", "Meera Shah", "Invited", "text-muted-foreground"],
                ].map(([initials, name, status, color]) => (
                  <li key={name} className="flex items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[11px] font-semibold">
                      {initials}
                    </span>
                    <span className="flex-1 truncate">{name}</span>
                    <span className={cn("text-xs font-medium", color)}>{status}</span>
                  </li>
                ))}
              </ul>
            </BentoCard>

            <BentoCard className="md:col-span-2" i={1}>
              <BentoTitle icon={CalendarClock} title="Countdown and calendar">
                Scheduled streams show a countdown and add to Google, Apple or Outlook.
              </BentoTitle>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[
                  ["02", "days"],
                  ["14", "hrs"],
                  ["37", "min"],
                ].map(([n, l]) => (
                  <div key={l} className="rounded-lg border bg-background py-2">
                    <p className="text-2xl font-semibold tabular-nums">{n}</p>
                    <p className="text-[11px] text-muted-foreground uppercase">{l}</p>
                  </div>
                ))}
              </div>
            </BentoCard>

            <BentoCard className="md:col-span-2" i={2}>
              <BentoTitle icon={Video} title="Replays at the same link">
                Recording starts with the stream, and the replay waits for anyone who missed it.
              </BentoTitle>
              <div className="mt-5 rounded-lg border bg-background p-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Replay</span>
                  <span className="tabular-nums">1:12:40</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-2/3 origin-left rounded-full bg-gradient-to-r from-live to-amber-500 transition-transform duration-700 group-hover:scale-x-125 motion-reduce:group-hover:scale-x-100" />
                </div>
              </div>
            </BentoCard>

            {[
              { icon: Users, title: "Co-hosts", body: "Run the stream together from different devices." },
              { icon: MessageSquare, title: "Live chat", body: "Viewers chat by name; hosts are clearly marked." },
              { icon: Clapperboard, title: "OBS ready", body: "RTMP URL and key for OBS or hardware encoders." },
            ].map(({ icon, title, body }, i) => (
              <BentoCard key={title} className="md:col-span-2" i={i}>
                <BentoTitle icon={icon} title={title}>
                  {body}
                </BentoTitle>
              </BentoCard>
            ))}
          </div>

          <dl className="il-reveal mt-16 grid grid-cols-3 divide-x rounded-2xl border bg-card text-center">
            {[
              ["< 1s", "delay to viewers"],
              ["1 link", "to share"],
              ["0", "ads, ever"],
            ].map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse px-2 py-6 sm:py-8">
                <dt className="mt-1 text-xs text-muted-foreground sm:text-sm">{l}</dt>
                <dd className="text-2xl font-semibold tracking-tight sm:text-4xl">{n}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------- Pricing ---------- */}
        <section
          id="pricing"
          aria-labelledby="pricing-heading"
          className="scroll-mt-16 border-y bg-[oklch(0.985_0.006_60)]"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:py-28 lg:grid-cols-2">
            <div className="il-reveal text-center lg:text-left">
              <p className="text-sm font-medium text-live">Pricing</p>
              <h2 id="pricing-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
                Free while we&apos;re <span className="font-serif font-normal italic">in beta</span>
              </h2>
              <p className="mx-auto mt-4 max-w-md text-lg text-muted-foreground lg:mx-0">
                No card, no trial clock. If paid plans arrive later, we&apos;ll tell you well before anything changes.
              </p>
            </div>

            <div className="il-reveal relative mx-auto w-full max-w-md overflow-hidden rounded-3xl p-px" style={stagger(1)}>
              <div aria-hidden className="il-ring" />
              <div className="relative rounded-[calc(1.5rem-1px)] bg-card p-8">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-lg font-semibold">Free</h3>
                  <span className="rounded-full bg-live/10 px-2.5 py-1 text-xs font-medium text-live">Beta</span>
                </div>
                <p className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-semibold tracking-tight">$0</span>
                  <span className="text-muted-foreground">/ month</span>
                </p>
                <ul className="mt-8 space-y-3 text-sm">
                  {[
                    `Up to ${free.maxConcurrentViewers} viewers at once`,
                    `${free.monthlyStreamHours} hours of streaming a month`,
                    `Replays kept for ${free.recordingRetentionDays} days`,
                    `Guest lists of up to ${free.maxGuestsPerStream}`,
                    `${free.maxCohostsPerStream} co-hosts per stream`,
                    "No ads on your streams",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-live/10">
                        <Check className="size-3.5 text-live" aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Button size="lg" variant="live" asChild className="mt-8 h-12 w-full text-base">
                  <Link href="/register">Create your free account</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section aria-labelledby="faq-heading" className="mx-auto max-w-3xl px-4 py-20 sm:py-28">
          <h2 id="faq-heading" className="il-reveal text-center text-3xl font-semibold tracking-tight sm:text-5xl">
            Questions
          </h2>
          <div className="mt-12 space-y-3">
            {FAQ.map(({ q, a }, i) => (
              <details
                key={q}
                className="il-reveal group rounded-2xl border bg-card px-5 transition-colors open:bg-muted/40"
                style={stagger(i)}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <span
                    aria-hidden
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- Final CTA ---------- */}
        <section className="px-4 pb-20 sm:pb-28">
          <div className="il-reveal relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-neutral-950 px-6 py-16 text-center text-white sm:py-24">
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
              <div className="il-aurora -top-1/2 left-1/4 size-[28rem] bg-live/40" />
              <div className="il-aurora right-1/4 -bottom-1/2 size-[24rem] bg-amber-500/25 [animation-delay:-9s]" />
              <div className="il-grid absolute inset-0" />
            </div>
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              Your next moment deserves{" "}
              <span className="il-text-gradient font-serif font-normal italic">an audience</span>
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-white/70">
              Set up your first stream in a minute. Your viewers will be watching a minute after that.
            </p>
            <Button
              size="lg"
              variant="live"
              asChild
              className="group mt-10 h-12 px-8 text-base shadow-[0_0_40px_-8px] shadow-live/70"
            >
              <Link href="/register">
                Start streaming free
                <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </Button>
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

function BentoCard({
  children,
  className,
  i = 0,
  dark = false,
}: {
  children: React.ReactNode;
  className?: string;
  i?: number;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "il-reveal group relative overflow-hidden rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5 motion-reduce:hover:translate-y-0",
        dark ? "border-neutral-800 bg-neutral-950 text-white" : "bg-card",
        className,
      )}
      style={stagger(i)}
    >
      {dark && <div aria-hidden className="absolute -top-16 -right-16 size-48 rounded-full bg-live/30 blur-3xl" />}
      <div className="relative">{children}</div>
    </div>
  );
}

function BentoTitle({
  icon: Icon,
  title,
  children,
  dark = false,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  children: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "inline-flex size-10 items-center justify-center rounded-xl",
          dark ? "bg-white/10 text-white" : "bg-live/10 text-live",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className={cn("mt-1.5 leading-relaxed", dark ? "text-white/65" : "text-muted-foreground")}>{children}</p>
    </>
  );
}
