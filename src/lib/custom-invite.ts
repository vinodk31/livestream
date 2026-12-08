import { SITE_NAME } from "@/lib/site";

/**
 * A pre-filled email asking the HearthLive team for a custom invitation design.
 * Returns null when no contact address is configured, so the offer is simply hidden.
 */
export function customInviteHref(email: string | null, event?: { title?: string; theme?: string }): string | null {
  if (!email) return null;
  const title = event?.title?.trim();
  const subject = title ? `Custom invitation for "${title}"` : `Custom invitation on ${SITE_NAME}`;
  const body = [
    "Hi! I'd love a custom invitation.",
    "",
    `Event: ${title || ""}`,
    "Date:",
    "Colours / style I like:",
    "Wording:",
    event?.theme ? `Closest design so far: ${event.theme}` : "",
    "",
    "(Feel free to attach photos or a sample you love.)",
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
