// Zod-free so client components can import these without pulling the validator into the bundle.
export const RSVP_RESPONSES = ["yes", "maybe", "no"] as const;
export type RsvpResponse = (typeof RSVP_RESPONSES)[number];
export const MAX_PARTY_SIZE = 20;
export type RsvpView = { response: RsvpResponse; partySize: number | null; note: string | null };
