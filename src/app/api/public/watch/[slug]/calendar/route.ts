import { NextResponse, type NextRequest } from "next/server";
import { buildIcs } from "@/lib/calendar";
import { json } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { metaFromHeaders } from "@/server/request";
import { accessCookieName, getViewerStream, inviteCookieName, resolveViewerAccess } from "@/server/streams/broadcast";
import { getPublicStream } from "@/server/streams/public";
import { watchUrl } from "@/server/streams/share";

/** .ics file for a scheduled stream (Apple Calendar, Outlook). Private streams need access first. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/public/watch/[slug]/calendar">) {
  const { slug } = await ctx.params;
  const meta = metaFromHeaders(request.headers);
  if (!(await rateLimit("viewerPoll", meta.ip ?? "unknown")).success) return json({ error: "rate_limited" }, 429);
  const [stream, access] = await Promise.all([getPublicStream(slug), getViewerStream(slug)]);
  if (!stream || !access || !stream.scheduledAt) return json({ error: "not_found" }, 404);
  const { ok, attendance } = await resolveViewerAccess(access, {
    pass: request.cookies.get(accessCookieName(access.id))?.value,
    invite: request.cookies.get(inviteCookieName(access.id))?.value,
  });
  if (!ok) return json({ error: "locked" }, 401);
  const ics = buildIcs({
    uid: stream.id,
    title: stream.title,
    description: stream.description ?? "",
    url: watchUrl(slug),
    start: stream.scheduledAt,
    durationMin: stream.scheduledDurationMin ?? 60,
    location: attendance === "in_person" ? stream.venue : null,
  });
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="hearthlive-${slug}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
