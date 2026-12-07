"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { acceptCohostAction } from "@/app/join/cohost/actions";
import { Button } from "@/components/ui/button";

export function AcceptCohostForm({ token, accepted, streamId }: { token: string; accepted: boolean; streamId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (accepted) {
    return (
      <Button asChild>
        <Link href={`/streams/${streamId}`}>You&apos;re already a co-host. Open the stream</Link>
      </Button>
    );
  }
  return (
    <div className="grid gap-2">
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await acceptCohostAction(token);
            if (res?.error) setError(res.error);
          })
        }
      >
        {pending && <Loader2 className="animate-spin" aria-hidden />} Accept and open the stream
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
