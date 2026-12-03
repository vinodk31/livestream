import { describe, expect, it } from "vitest";
import { buildIcs, formatWhen, googleCalendarUrl } from "@/lib/calendar";
import { parseGuestList } from "@/server/invites/service";

const event = {
  uid: "abc",
  title: "Sunday Service; Christmas, special",
  description: "Line one\nLine two",
  url: "https://example.test/watch/abc123xyz",
  start: new Date("2026-12-06T13:30:00Z"),
  durationMin: 90,
};

describe("calendar", () => {
  it("builds a valid, escaped, CRLF .ics with an alarm", () => {
    const ics = buildIcs(event, new Date("2026-12-01T00:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261206T133000Z");
    expect(ics).toContain("DTEND:20261206T150000Z");
    expect(ics).toContain("SUMMARY:Sunday Service\; Christmas\\, special");
    expect(ics).toContain("Line one\\nLine two");
    expect(ics).toContain("TRIGGER:-PT10M");
    for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });

  it("builds a Google Calendar link", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("dates")).toBe("20261206T133000Z/20261206T150000Z");
    expect(url.searchParams.get("details")).toContain(event.url);
  });

  it("words the time in the host's zone", () => {
    expect(formatWhen(event.start, "Asia/Kolkata")).toMatch(/Sunday, December 6, 2026 at 7:00\s?PM \(GMT\+5:30\)/);
    expect(formatWhen(event.start, null)).toMatch(/1:30\s?PM \(UTC\)/);
  });
});

describe("guest list parsing", () => {
  it("reads names, emails, link-only guests; dedupes and reports bad lines", () => {
    const { entries, invalid } = parseGuestList(
      [
        "Priya Sharma <Priya@Example.com>",
        '"Arjun K" <arjun@example.com>',
        "carol@example.com",
        "Dave, dave@example.com",
        "Grandma",
        "priya@example.com",
        "broken@",
        "",
      ].join("\n"),
    );
    expect(entries).toEqual([
      { name: "Priya Sharma", email: "priya@example.com" },
      { name: "Arjun K", email: "arjun@example.com" },
      { name: null, email: "carol@example.com" },
      { name: "Dave", email: "dave@example.com" },
      { name: "Grandma", email: null },
    ]);
    expect(invalid).toEqual(["broken@"]);
  });
});
