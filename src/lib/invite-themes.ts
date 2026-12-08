/**
 * Invitation card designs. Colours are plain hex so the same theme can style the web card,
 * the host's live preview and the invite email (which needs inline styles).
 */
export type InviteThemeId = "classic" | "wedding" | "birthday" | "memorial" | "service";

export type InviteTheme = {
  id: InviteThemeId;
  /** Name shown in the design picker. */
  label: string;
  occasion: string;
  /** Small line above the title, e.g. "Together with their families". */
  kicker: string;
  /** Used when the host leaves the invitation message empty. */
  defaultMessage: string;
  paper: string;
  ink: string;
  /** Headings, dividers and the RSVP button. */
  accent: string;
  /** Muted text on the paper. */
  muted: string;
  /** Envelope outside and the inside of its flap. */
  envelope: string;
  liner: string;
  ornament: "ember" | "botanical" | "confetti" | "olive" | "rays";
};

export const INVITE_THEMES: Record<InviteThemeId, InviteTheme> = {
  classic: {
    id: "classic",
    label: "Ember",
    occasion: "Any occasion",
    kicker: "You're invited",
    defaultMessage: "Join us live, wherever you are in the world.",
    paper: "#fffaf3",
    ink: "#1c1917",
    accent: "#c2410c",
    muted: "#78716c",
    envelope: "#e9c9a6",
    liner: "#dc2626",
    ornament: "ember",
  },
  wedding: {
    id: "wedding",
    label: "Ivory & Gold",
    occasion: "Wedding",
    kicker: "Together with their families",
    defaultMessage: "request the pleasure of your company as they celebrate their marriage.",
    paper: "#fdfaf2",
    ink: "#3a2f23",
    accent: "#a67c3d",
    muted: "#8a7a66",
    envelope: "#ece1cb",
    liner: "#c9a86a",
    ornament: "botanical",
  },
  birthday: {
    id: "birthday",
    label: "Confetti",
    occasion: "Birthday",
    kicker: "Let's celebrate",
    defaultMessage: "Pop in, raise a glass and help us make a wish!",
    paper: "#fff8fa",
    ink: "#2b1b3d",
    accent: "#d6336c",
    muted: "#7d6a86",
    envelope: "#f9cfdc",
    liner: "#7c3aed",
    ornament: "confetti",
  },
  memorial: {
    id: "memorial",
    label: "Sage",
    occasion: "Memorial",
    kicker: "In loving memory",
    defaultMessage: "Join us as we gather to remember and celebrate a life well lived.",
    paper: "#f7f8f4",
    ink: "#2d3830",
    accent: "#5f7560",
    muted: "#78837a",
    envelope: "#dfe5da",
    liner: "#8ea08b",
    ornament: "olive",
  },
  service: {
    id: "service",
    label: "Midnight",
    occasion: "Service",
    kicker: "Join us",
    defaultMessage: "All are welcome. Gather with us from wherever you are.",
    paper: "#f8f6f0",
    ink: "#1d2842",
    accent: "#a7802f",
    muted: "#6f7487",
    envelope: "#26324f",
    liner: "#c9a24f",
    ornament: "rays",
  },
};

export const INVITE_THEME_IDS = Object.keys(INVITE_THEMES) as InviteThemeId[];

export function inviteTheme(id: string | null | undefined): InviteTheme {
  return INVITE_THEMES[(id ?? "") as InviteThemeId] ?? INVITE_THEMES.classic;
}
