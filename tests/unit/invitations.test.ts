import { describe, expect, it } from "vitest";
import { INVITE_THEME_IDS, INVITE_THEMES, inviteTheme } from "@/lib/invite-themes";
import { rsvpSchema } from "@/lib/validation/rsvp";
import { guestInviteMessage } from "@/server/email/templates";

describe("invitation themes", () => {
  it("every theme is complete and lookups fall back to classic", () => {
    for (const id of INVITE_THEME_IDS) {
      const t = INVITE_THEMES[id];
      expect(t.id).toBe(id);
      for (const c of [t.paper, t.ink, t.accent, t.muted, t.envelope, t.liner]) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(inviteTheme("wedding").id).toBe("wedding");
    expect(inviteTheme("bogus").id).toBe("classic");
    expect(inviteTheme(null).id).toBe("classic");
  });
});

describe("rsvp validation", () => {
  it("normalises party size and note", () => {
    expect(rsvpSchema.parse({ response: "yes", partySize: "3", note: "  So   happy  for you! " })).toEqual({
      response: "yes",
      partySize: 3,
      note: "So happy for you!",
    });
    expect(rsvpSchema.parse({ response: "maybe", partySize: 99, note: "" })).toMatchObject({ partySize: 1, note: null });
    expect(rsvpSchema.parse({ response: "no", partySize: 4 })).toMatchObject({ partySize: null });
  });

  it("rejects unknown responses and trims long notes", () => {
    expect(rsvpSchema.safeParse({ response: "definitely" }).success).toBe(false);
    expect(rsvpSchema.parse({ response: "yes", note: "x".repeat(900) }).note).toHaveLength(500);
  });
});

describe("invite email", () => {
  const base = {
    to: "a@example.com",
    guestName: "Asha <b>",
    hostName: "Priya",
    title: "Our wedding",
    link: "https://hearthlive.com/i/abc",
    when: null,
    googleCalendarUrl: null,
    ics: null,
  };
  it("uses the theme's colours and message, escapes guest input, and labels the RSVP button", () => {
    const m = guestInviteMessage({ ...base, theme: "wedding", message: "Dinner <after>", rsvp: true });
    expect(m.html).toContain(INVITE_THEMES.wedding.paper);
    expect(m.html).toContain("Together with their families");
    expect(m.html).toContain("Dinner &lt;after&gt;");
    expect(m.html).toContain("Asha &lt;b&gt;");
    expect(m.html).toContain("RSVP &amp; watch");
    expect(m.text).toContain(base.link);
  });
  it("falls back to the classic card and default message", () => {
    const m = guestInviteMessage(base);
    expect(m.html).toContain(INVITE_THEMES.classic.defaultMessage.replace("'", "&#39;"));
    expect(m.html).toContain("Open your invitation");
    expect(m.html).toContain("Date to be announced");
  });
});
