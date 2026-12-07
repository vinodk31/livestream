"use client";

// Replaces the root layout when it fails, so global styles aren't available: inline styles only.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          padding: 16,
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "#fff",
          color: "#0a0a0a",
        }}
      >
        <h1 style={{ fontSize: 24, margin: 0 }}>InstantLive is having trouble</h1>
        <p style={{ margin: 0, color: "#57534e", maxWidth: 420 }}>
          Something went wrong on our side. Please try again in a moment.
        </p>
        <button
          onClick={() => retry()}
          style={{
            border: 0,
            borderRadius: 8,
            padding: "10px 18px",
            background: "#0a0a0a",
            color: "#fff",
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
        {digest && <p style={{ margin: 0, fontFamily: "monospace", fontSize: 12, color: "#78716c" }}>Reference: {digest}</p>}
      </body>
    </html>
  );
}
