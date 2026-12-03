"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { leaveStreamAction } from "@/app/(app)/streams/actions";
import { Button } from "@/components/ui/button";

export function LeaveStreamButton({ memberId }: { memberId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm("Stop being a co-host of this stream?")) return;
        start(async () => {
          await leaveStreamAction(memberId);
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <LogOut aria-hidden />} Leave
    </Button>
  );
}
