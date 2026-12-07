import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME}: go live with one link`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "linear-gradient(135deg, #0c0a09 0%, #1c1917 55%, #431407 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 600 }}>
          <svg width="44" height="44" viewBox="0 0 24 24">
            <defs>
              <linearGradient id="e" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#ef4444" />
                <stop offset="0.6" stopColor="#f97316" />
                <stop offset="1" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
            <path
              fill="url(#e)"
              d="M12 1.8c.9 3.1 4.9 5.6 4.9 10.6a4.9 4.9 0 0 1-9.8 0c0-2.4 1-4.1 2.4-5.4.1 1.7.9 2.9 2.1 3.4-.6-3.1-.3-5.9.4-8.6Z"
            />
          </svg>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Go live. Share a link.
          </div>
          <div style={{ fontSize: 36, color: "#d6d3d1" }}>
            Viewers watch instantly. No account, no app, no ads.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#a8a29e" }}>
          <span>Guest lists</span>·<span>Passcodes</span>·<span>Replays</span>·<span>Calendar invites</span>
        </div>
      </div>
    ),
    size,
  );
}
