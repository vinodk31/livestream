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
          background: "linear-gradient(135deg, #0a0a0a 0%, #1c1917 60%, #3b0d0d 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 600 }}>
          <div style={{ width: 28, height: 28, borderRadius: 999, background: "#ef4444", display: "flex" }} />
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
