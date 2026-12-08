"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/app/(auth)/actions";
import type { FieldErrors } from "@/lib/validation/auth";
import { invitationFormSchema, streamFormSchema } from "@/lib/validation/stream";
import { getCurrentUser } from "@/server/auth/session";
import { rateLimit } from "@/server/rate-limit";
import { getRequestMeta } from "@/server/request";
import { MAX_IMAGE_BYTES, StorageError } from "@/server/storage";
import { deleteRecording } from "@/server/streams/recording-service";
import {
  InviteError,
  addGuests,
  inviteCohost,
  parseGuestList,
  removeCohost,
  removeGuest,
  resendGuestInvite,
  setGuestAttendance,
  setGuestRevoked,
  type Attendance,
} from "@/server/invites/service";
import {
  StreamError,
  createStream,
  deleteStream,
  resetStreamLink,
  setThumbnail,
  updateInvitation,
  updateStream,
} from "@/server/streams/service";

const SIGNED_OUT: FormState = { status: "error", message: "Your session expired. Please sign in again." };
const TOO_MANY: FormState = { status: "error", message: "You're doing that a lot. Please wait a few minutes." };

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function formValues(formData: FormData): Record<string, string> {
  return {
    title: str(formData, "title"),
    description: str(formData, "description"),
    privacy: str(formData, "privacy"),
    chatEnabled: str(formData, "chatEnabled"),
    recordingEnabled: str(formData, "recordingEnabled"),
    scheduledAt: str(formData, "scheduledAt"),
    scheduledLocal: str(formData, "scheduledLocal"),
    scheduledDurationMin: str(formData, "scheduledDurationMin"),
    scheduledTz: str(formData, "scheduledTz"),
  };
}

async function fileBytes(formData: FormData, key: string): Promise<Uint8Array | null | "too_large"> {
  const file = formData.get(key);
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) return "too_large";
  return new Uint8Array(await file.arrayBuffer());
}

function errorState(err: unknown, values?: Record<string, string>): FormState {
  if (err instanceof StreamError) {
    switch (err.code) {
      case "passcode_required":
        return { status: "error", fieldErrors: { passcode: ["Private streams need a passcode"] }, values };
      case "limit_reached":
        return { status: "error", message: "You've reached your plan's stream limit. Delete an old stream first.", values };
      case "is_live":
        return { status: "error", message: "End the broadcast before deleting this stream." };
      case "not_found":
        return { status: "error", message: "This stream no longer exists." };
    }
  }
  if (err instanceof StorageError) {
    const message =
      err.code === "not_configured"
        ? "Image uploads aren't set up yet (connect Vercel Blob)."
        : err.code === "too_large"
          ? "That image is over 2 MB."
          : "Use a JPEG, PNG or WebP image.";
    return { status: "error", fieldErrors: { thumbnail: [message] }, values };
  }
  console.error("[streams]", err);
  return { status: "error", message: "Something went wrong. Please try again.", values };
}

export async function createStreamAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const values = formValues(formData);
  const parsed = streamFormSchema.safeParse({ ...values, passcode: str(formData, "passcode") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors as FieldErrors, values };
  }
  if (!(await rateLimit("streamWrite", user.id)).success) return { ...TOO_MANY, values };

  const thumbnail = await fileBytes(formData, "thumbnail");
  if (thumbnail === "too_large") return { status: "error", fieldErrors: { thumbnail: ["That image is over 2 MB."] }, values };

  let id: string;
  try {
    id = (await createStream(user.id, parsed.data, await getRequestMeta(), thumbnail)).id;
  } catch (err) {
    return errorState(err, values);
  }
  revalidatePath("/streams");
  revalidatePath("/dashboard");
  revalidatePath("/invitations");
  // Started from the Invitations tab: carry on there to design the card and add guests.
  redirect(str(formData, "next") === "invitation" ? `/invitations/${id}?created=1` : `/streams/${id}?created=1`);
}

export async function updateStreamAction(streamId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const values = formValues(formData);
  const parsed = streamFormSchema.safeParse({ ...values, passcode: str(formData, "passcode") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors as FieldErrors, values };
  }
  if (!(await rateLimit("streamWrite", user.id)).success) return { ...TOO_MANY, values };
  try {
    await updateStream(streamId, user.id, parsed.data, await getRequestMeta());
  } catch (err) {
    return errorState(err, values);
  }
  revalidatePath(`/streams/${streamId}`);
  revalidatePath("/streams");
  revalidatePath(`/invitations/${streamId}`);
  revalidatePath("/invitations");
  return { status: "success", message: "Changes saved.", values };
}

export async function updateInvitationAction(streamId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const values = {
    inviteTheme: str(formData, "inviteTheme"),
    inviteMessage: str(formData, "inviteMessage"),
    venue: str(formData, "venue"),
    rsvpEnabled: str(formData, "rsvpEnabled"),
  };
  const parsed = invitationFormSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors as FieldErrors, values };
  }
  if (!(await rateLimit("streamWrite", user.id)).success) return { ...TOO_MANY, values };
  try {
    await updateInvitation(streamId, user.id, parsed.data, await getRequestMeta());
  } catch (err) {
    return errorState(err, values);
  }
  revalidatePath(`/invitations/${streamId}`);
  revalidatePath("/invitations");
  revalidatePath(`/streams/${streamId}`);
  return { status: "success", message: "Invitation saved. Guests see the new design the next time they open their link.", values };
}

export async function uploadThumbnailAction(streamId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!(await rateLimit("upload", user.id)).success) return TOO_MANY;
  const bytes = await fileBytes(formData, "thumbnail");
  if (bytes === "too_large") return { status: "error", fieldErrors: { thumbnail: ["That image is over 2 MB."] } };
  if (!bytes) return { status: "error", fieldErrors: { thumbnail: ["Choose an image to upload."] } };
  try {
    await setThumbnail(streamId, user.id, bytes, await getRequestMeta());
  } catch (err) {
    return errorState(err);
  }
  revalidatePath(`/streams/${streamId}`);
  revalidatePath("/streams");
  return { status: "success", message: "Thumbnail updated." };
}

export async function removeThumbnailAction(streamId: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  try {
    await setThumbnail(streamId, user.id, null, await getRequestMeta());
  } catch (err) {
    return errorState(err);
  }
  revalidatePath(`/streams/${streamId}`);
  revalidatePath("/streams");
  return { status: "success", message: "Thumbnail removed." };
}

export async function resetLinkAction(streamId: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!(await rateLimit("streamWrite", user.id)).success) return TOO_MANY;
  try {
    await resetStreamLink(streamId, user.id, await getRequestMeta());
  } catch (err) {
    return errorState(err);
  }
  revalidatePath(`/streams/${streamId}`);
  return { status: "success", message: "New link created. The old link no longer works." };
}

export async function deleteStreamAction(streamId: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  try {
    await deleteStream(streamId, user.id, await getRequestMeta());
  } catch (err) {
    return errorState(err);
  }
  revalidatePath("/streams");
  revalidatePath("/dashboard");
  redirect("/streams?deleted=1");
}

export async function deleteRecordingAction(streamId: string, sessionId: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  try {
    await deleteRecording(sessionId, user.id, await getRequestMeta());
  } catch (err) {
    console.error("[recording.delete]", err);
    return { status: "error", message: "Couldn't delete the recording. Please try again." };
  }
  revalidatePath(`/streams/${streamId}`);
  return { status: "success", message: "Recording deleted." };
}

// ---------- Invites ----------

function inviteError(err: unknown): FormState {
  if (err instanceof InviteError) {
    const messages: Record<InviteError["code"], string> = {
      not_found: "This stream no longer exists.",
      limit_reached: "That's more than your plan allows for this stream.",
      self: "You already own this stream.",
      wrong_account: "That invitation is for a different email address.",
      already_member: "That person has already been invited.",
      invite_only_signup: "Sign-up is invite-only.",
      no_valid_entries: "Add at least one valid name or email.",
      upgrade_required: "Email invitations are part of the Basic and Plus plans. You can still copy each guest's link or send it on WhatsApp.",
    };
    return { status: "error", message: messages[err.code] };
  }
  console.error("[invites]", err);
  return { status: "error", message: "Something went wrong. Please try again." };
}

export async function addGuestsAction(streamId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!(await rateLimit("streamWrite", user.id)).success) return TOO_MANY;
  const text = str(formData, "guests").slice(0, 20_000);
  const { entries, invalid } = parseGuestList(text);
  if (entries.length === 0) {
    return { status: "error", message: invalid.length ? `Couldn't read: ${invalid.slice(0, 3).join(", ")}` : "Add at least one guest.", values: { guests: text } };
  }
  const attendance: Attendance = str(formData, "attendance") === "in_person" ? "in_person" : "online";
  try {
    const { added, skipped } = await addGuests(
      streamId,
      user.id,
      entries,
      { sendEmails: str(formData, "sendEmails") === "on", attendance },
      await getRequestMeta(),
    );
    revalidateGuests(streamId);
    const parts = [`Added ${added} ${added === 1 ? "guest" : "guests"}.`];
    if (skipped) parts.push(`${skipped} already on the list.`);
    if (invalid.length) parts.push(`Skipped ${invalid.length} invalid ${invalid.length === 1 ? "line" : "lines"}: ${invalid.slice(0, 3).join(", ")}`);
    return { status: "success", message: parts.join(" ") };
  } catch (err) {
    return { ...inviteError(err), values: { guests: text } };
  }
}

function revalidateGuests(streamId: string) {
  revalidatePath(`/streams/${streamId}`);
  revalidatePath(`/invitations/${streamId}`);
  revalidatePath("/invitations");
}

async function guestOp(streamId: string, fn: (userId: string) => Promise<unknown>, ok: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  try {
    await fn(user.id);
  } catch (err) {
    return inviteError(err);
  }
  revalidateGuests(streamId);
  return { status: "success", message: ok };
}

export async function resendGuestAction(streamId: string, inviteId: string) {
  const user = await getCurrentUser();
  if (user && !(await rateLimit("guestResend", user.id)).success) return TOO_MANY;
  return guestOp(streamId, (uid) => resendGuestInvite(inviteId, uid), "Invite sent again.");
}
export async function revokeGuestAction(streamId: string, inviteId: string, revoked: boolean) {
  return guestOp(streamId, async (uid) => setGuestRevoked(inviteId, uid, revoked, await getRequestMeta()), revoked ? "Link revoked." : "Link restored.");
}
export async function setGuestAttendanceAction(streamId: string, inviteId: string, attendance: Attendance) {
  return guestOp(
    streamId,
    async (uid) => setGuestAttendance(inviteId, uid, attendance, await getRequestMeta()),
    attendance === "in_person" ? "Marked as attending in person." : "Marked as watching online.",
  );
}
export async function removeGuestAction(streamId: string, inviteId: string) {
  return guestOp(streamId, (uid) => removeGuest(inviteId, uid), "Guest removed.");
}

export async function inviteCohostAction(streamId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!(await rateLimit("streamWrite", user.id)).success) return TOO_MANY;
  try {
    await inviteCohost(streamId, user.id, str(formData, "email"), await getRequestMeta());
  } catch (err) {
    return { ...inviteError(err), values: { email: str(formData, "email") } };
  }
  revalidatePath(`/streams/${streamId}`);
  return { status: "success", message: "Invitation sent." };
}

export async function removeCohostAction(streamId: string, memberId: string) {
  return guestOp(streamId, async (uid) => removeCohost(memberId, uid, await getRequestMeta()), "Co-host removed.");
}

export async function leaveStreamAction(memberId: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  try {
    await removeCohost(memberId, user.id, await getRequestMeta());
  } catch (err) {
    return inviteError(err);
  }
  revalidatePath("/streams");
  redirect("/streams");
}
