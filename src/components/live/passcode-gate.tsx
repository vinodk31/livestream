"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Frosted card on the ember stage, shared by both gates. */
function GateCard({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative isolate mx-auto mt-6 max-w-md sm:mt-14">
      <div className="il-stage-glow" aria-hidden />
      <div className="il-enter grid justify-items-center gap-4 rounded-3xl border border-white/10 bg-neutral-900/80 px-6 py-10 text-center shadow-2xl shadow-black/40 backdrop-blur-xl sm:px-10">
        <div className="relative grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-live to-amber-500 text-white shadow-lg shadow-live/30">
          {icon}
        </div>
        {children}
      </div>
    </div>
  );
}

export function PasscodeGate({ slug }: { slug: string }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode.trim()) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/watch/${slug}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(body.message ?? "That passcode isn't right.");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't check the passcode. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <GateCard icon={<KeyRound className="size-6" aria-hidden />}>
      <div className="grid gap-1.5">
        <p className="text-xs font-semibold tracking-[0.2em] text-amber-300/90 uppercase">You&apos;re invited</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          A <span className="il-text-gradient font-serif text-3xl italic">private</span> stream
        </h1>
        <p className="text-sm text-white/70">Enter the passcode the host shared with you.</p>
      </div>
      <form onSubmit={submit} className="grid w-full gap-3" noValidate>
        <label htmlFor="passcode" className="sr-only">
          Passcode
        </label>
        <Input
          id="passcode"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          autoComplete="off"
          autoFocus
          maxLength={64}
          placeholder="Passcode"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "passcode-error" : undefined}
          className="h-11 rounded-xl border-white/15 bg-white/10 text-center text-base tracking-wide text-white placeholder:text-white/40 focus-visible:border-amber-300/60 focus-visible:ring-amber-300/20"
        />
        {error && (
          <p id="passcode-error" className="text-sm text-red-300" role="alert">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="live"
          size="lg"
          disabled={pending || !passcode.trim()}
          className="h-11 w-full rounded-xl shadow-lg shadow-live/25"
        >
          {pending && <Loader2 className="animate-spin" aria-hidden />} Join the stream
        </Button>
      </form>
    </GateCard>
  );
}

export function InviteOnlyGate() {
  return (
    <GateCard icon={<MailCheck className="size-6" aria-hidden />}>
      <div className="grid gap-1.5">
        <p className="text-xs font-semibold tracking-[0.2em] text-amber-300/90 uppercase">Guest list only</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          This stream is <span className="il-text-gradient font-serif text-3xl italic">invite-only</span>
        </h1>
      </div>
      <p className="text-sm text-white/70">
        Open the personal link from your invitation email or message. If you were invited and still see this, ask the host to send
        your link again.
      </p>
    </GateCard>
  );
}
