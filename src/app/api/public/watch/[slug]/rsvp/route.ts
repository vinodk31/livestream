import type { NextRequest } from "next/server";
import { rsvpSchema } from "@/lib/validation/rsvp";
import { crossOrigin, json } from "@/server/http";
import { RsvpError, submitRsvp } from "@/server/invites/rsvp";
import { rateLimit } from "@/server/rate-limit";
import { metaFromHeaders } from "@/server/request";
import { getViewerStream, inviteCookieName, resolveViewerAccess } from "@/server/streams/broadcast";

/** A guest with a personal invite link answers the RSVP. The invite comes from their signed cookie. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/public/watch/[slug]/rsvp">) {
  if (crossOrigin(request)) return json({ error: "forbidden" }, 403);
  const { slug } = await ctx.params;
  const meta = metaFromHeaders(request.headers);
  if (!(await rateLimit("rsvp", `${meta.ip ?? "unknown"}:${slug}`)).success) {
    return json({ error: "rate_limited", message: "Too many tries. Wait a few minutes and try again." }, 429);
  }
  const stream = await getViewerStream(slug);
  if (!stream) return json({ error: "not_found", message: "Stream not found." }, 404);
  const { inviteId } = await resolveViewerAccess(stream, { invite: request.cookies.get(inviteCookieName(stream.id))?.value });
  if (!inviteId) {
    return json({ error: "not_invited", message: "Open the personal link from your invitation to RSVP." }, 403);
  }
  const parsed = rsvpSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "invalid", message: "Choose whether you'll be watching." }, 400);
  try {
    return json({ ok: true, rsvp: await submitRsvp(stream.id, inviteId, parsed.data) });
  } catch (err) {
    if (err instanceof RsvpError) {
      return err.code === "closed"
        ? json({ error: "closed", message: "The host isn't collecting RSVPs for this event." }, 409)
        : json({ error: "not_found", message: "This invitation is no longer valid." }, 404);
    }
    console.error("[watch.rsvp]", err);
    return json({ error: "server_error", message: "Something went wrong. Please try again." }, 500);
  }
}
