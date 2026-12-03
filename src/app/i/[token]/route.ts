import { NextResponse, type NextRequest } from "next/server";
import { openInvite } from "@/server/invites/service";
import { inviteCookieName, inviteCookieValue } from "@/server/streams/broadcast";
import { rateLimit } from "@/server/rate-limit";
import { metaFromHeaders } from "@/server/request";

/** Personal guest link: remembers the invite in this browser, then opens the stream. */
export async function GET(request: NextRequest, ctx: RouteContext<"/i/[token]">) {
  const meta = metaFromHeaders(request.headers);
  if (!(await rateLimit("viewerJoin", meta.ip ?? "unknown")).success) {
    return new NextResponse("Too many requests", { status: 429 });
  }
  const { token } = await ctx.params;
  const invite = await openInvite(token);
  if (!invite) return NextResponse.redirect(new URL("/invite/invalid", request.url));
  const res = NextResponse.redirect(new URL(`/watch/${invite.slug}`, request.url));
  res.cookies.set(inviteCookieName(invite.streamId), inviteCookieValue(invite.streamId, invite.inviteId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
