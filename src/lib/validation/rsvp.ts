import { z } from "zod";
import { MAX_PARTY_SIZE, RSVP_RESPONSES } from "@/lib/rsvp";

export { MAX_PARTY_SIZE, RSVP_RESPONSES, type RsvpResponse, type RsvpView } from "@/lib/rsvp";

/** A guest's answer. Party size only matters if they're watching; "no" stores none. */
export const rsvpSchema = z
  .object({
    response: z.enum(RSVP_RESPONSES, "Choose an answer"),
    partySize: z.coerce.number().int().min(1).max(MAX_PARTY_SIZE).catch(1),
    note: z
      .string()
      .nullish()
      .transform((v) => (v ?? "").replace(/\s+/g, " ").trim().slice(0, 500) || null),
  })
  .transform((v) => ({ ...v, partySize: v.response === "no" ? null : v.partySize }));

export type RsvpInput = z.infer<typeof rsvpSchema>;
