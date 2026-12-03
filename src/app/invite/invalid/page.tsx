import type { Metadata } from "next";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Invite link not valid", robots: { index: false } };

export default function InvalidInvite() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-neutral-950 px-6 text-center text-white">
      <Logo className="text-white" />
      <h1 className="text-xl font-semibold">This invite link isn&apos;t valid anymore</h1>
      <p className="max-w-sm text-sm text-white/70">
        The host may have removed it, or the stream was taken down. Ask the person who invited you for a new link.
      </p>
    </main>
  );
}
