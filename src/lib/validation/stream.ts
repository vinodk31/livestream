import { z } from "zod";
import { INVITE_THEME_IDS } from "@/lib/invite-themes";

export const PRIVACY_OPTIONS = ["public", "unlisted", "private", "invite"] as const;
export type Privacy = (typeof PRIVACY_OPTIONS)[number];

/** HTML checkboxes send "on" when ticked and nothing at all when not. */
const checkbox = z
  .string()
  .nullish()
  .transform((v) => v === "on" || v === "true");

export const streamFormSchema = z
  .object({
    title: z.string().trim().min(1, "Give your stream a title").max(120, "Keep the title under 120 characters"),
    description: z
      .string()
      .trim()
      .max(2000, "Keep the description under 2,000 characters")
      .transform((v) => v || null),
    privacy: z.enum(PRIVACY_OPTIONS, "Choose who can watch"),
    passcode: z
      .string()
      .trim()
      .max(32, "Use at most 32 characters")
      .refine((v) => v === "" || v.length >= 4, "Use at least 4 characters")
      .transform((v) => v || null),
    chatEnabled: checkbox,
    recordingEnabled: checkbox,
    /** ISO instant computed in the browser from the host's local date/time. Empty = not scheduled. */
    scheduledAt: z
      .string()
      .nullish()
      .transform((v, ctx) => {
        if (!v) return null;
        const d = new Date(v);
        if (Number.isNaN(d.getTime())) {
          ctx.addIssue({ code: "custom", message: "Enter a valid date and time" });
          return z.NEVER;
        }
        return d;
      }),
    scheduledDurationMin: z.coerce
      .number()
      .int()
      .min(15)
      .max(12 * 60)
      .nullish()
      .catch(60)
      .transform((v) => v ?? 60),
    scheduledTz: z
      .string()
      .max(64)
      .regex(/^[A-Za-z0-9_+\-/]*$/)
      .nullish()
      .catch(null)
      .transform((v) => v || null),
  });

export type StreamFormInput = z.infer<typeof streamFormSchema>;

/** The Invitations tab's design form. Separate from the stream form so neither resets the other. */
export const invitationFormSchema = z.object({
  /** Invitation design; anything unknown falls back to the default. */
  inviteTheme: z.enum(INVITE_THEME_IDS).catch("classic"),
  inviteMessage: z
    .string()
    .trim()
    .max(300, "Keep the invitation message under 300 characters")
    .nullish()
    .transform((v) => v || null),
  venue: z
    .string()
    .trim()
    .max(300, "Keep the venue under 300 characters")
    .nullish()
    .transform((v) => v || null),
  rsvpEnabled: checkbox,
});

export type InvitationFormInput = z.infer<typeof invitationFormSchema>;
