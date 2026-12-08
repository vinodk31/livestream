/** Calendar helpers for scheduled streams: .ics files (Apple, Outlook) and Google Calendar links. */

export type CalendarEvent = {
  uid: string;
  title: string;
  description: string;
  url: string;
  start: Date;
  durationMin: number;
  /** Street address for in-person guests. Online events use the link as the location. */
  location?: string | null;
};

/** In-person invitations point to the invitation page; online ones say where to watch. */
function linkLine(e: Pick<CalendarEvent, "url" | "location">): string {
  return e.location ? `Your invitation: ${e.url}` : `Watch: ${e.url}`;
}

function icsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** RFC 5545 text escaping. */
function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** RFC 5545 line folding at 75 octets. */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 75) {
    let cut = 75;
    while (Buffer.byteLength(rest.slice(0, cut)) > 75) cut--;
    out.push(rest.slice(0, cut));
    rest = " " + rest.slice(cut);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function buildIcs(e: CalendarEvent, now = new Date()): string {
  const end = new Date(e.start.getTime() + e.durationMin * 60_000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HearthLive//Streams//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // Stable from the original name so calendar apps keep matching events already sent.
    `UID:${e.uid}@instantlive`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(e.start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(`${e.description ? `${e.description}\n\n` : ""}${linkLine(e)}`)}`,
    `URL:${e.url}`,
    `LOCATION:${icsText(e.location || e.url)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(`${e.title} starts in 10 minutes`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(e: Omit<CalendarEvent, "uid">): string {
  const end = new Date(e.start.getTime() + e.durationMin * 60_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${icsDate(e.start)}/${icsDate(end)}`,
    details: `${e.description ? `${e.description}\n\n` : ""}${linkLine(e)}`,
    location: e.location || e.url,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** "Sat, Dec 6, 2026, 7:00 PM GMT+5:30" in the host's time zone. */
export function formatWhen(start: Date, timeZone: string | null): string {
  try {
    return new Intl.DateTimeFormat("en", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: timeZone ?? "UTC",
      timeZoneName: undefined,
    }).format(start) + ` (${shortZone(start, timeZone ?? "UTC")})`;
  } catch {
    return start.toUTCString();
  }
}

function shortZone(d: Date, timeZone: string): string {
  const part = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "short" })
    .formatToParts(d)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}
