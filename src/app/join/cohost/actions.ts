"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { InviteError, acceptCohostInvite } from "@/server/invites/service";
import { getRequestMeta } from "@/server/request";

export async function acceptCohostAction(token: string): Promise<{ error: string } | void> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/join/cohost/${token}`)}`);
  let streamId: string;
  try {
    streamId = await acceptCohostInvite(token, user, await getRequestMeta());
  } catch (err) {
    if (err instanceof InviteError && err.code === "wrong_account") return { error: "This invitation is for a different email address." };
    if (err instanceof InviteError) return { error: "This invitation isn't valid anymore." };
    console.error("[cohost.accept]", err);
    return { error: "Something went wrong. Please try again." };
  }
  redirect(`/streams/${streamId}?joined=1`);
}
