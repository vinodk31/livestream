"use client";

import { useSyncExternalStore } from "react";
import { MessageCircle, MessageSquareText, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
/** "sms:?&body=" opens the Messages app with the text filled in on both iOS and Android. */
export const smsUrl = (text: string) => `sms:?&body=${encodeURIComponent(text)}`;

const noSubscribe = () => () => {};

/**
 * Send a ready-written message over WhatsApp or text, or (on phones) the system share sheet
 * for any other app. The host picks the recipient in the app that opens.
 */
export function ShareButtons({
  text,
  title,
  className,
  labels = true,
}: {
  /** The whole message, link included. */
  text: string;
  /** Used as the share sheet's title. */
  title?: string;
  className?: string;
  /** Icon-only buttons (with accessible names) when false. */
  labels?: boolean;
}) {
  // False on the server and during hydration, then the browser's real answer.
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      <Button variant="outline" size="sm" asChild>
        <a
          href={whatsappUrl(text)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={labels ? undefined : "Send on WhatsApp"}
        >
          <MessageCircle aria-hidden /> {labels && "WhatsApp"}
        </a>
      </Button>
      <Button variant="outline" size="sm" asChild>
        <a href={smsUrl(text)} aria-label={labels ? undefined : "Send as a text message"}>
          <MessageSquareText aria-hidden /> {labels && "Text"}
        </a>
      </Button>
      {canShare && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={labels ? undefined : "Share with another app"}
          onClick={() => navigator.share({ title, text }).catch(() => {})}
        >
          <Share2 aria-hidden /> {labels && "More"}
        </Button>
      )}
    </div>
  );
}
