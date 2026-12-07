import { describe, expect, it } from "vitest";
import { buildCsp, generateNonce } from "@/server/csp";

function directives(csp: string): Record<string, string[]> {
  return Object.fromEntries(
    csp.split(";").map((d) => {
      const [name, ...values] = d.trim().split(/\s+/);
      return [name, values];
    }),
  );
}

describe("CSP", () => {
  it("generates a fresh, unguessable nonce each time", () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(16);
  });

  it("locks scripts to the nonce and blocks framing, plugins and foreign forms", () => {
    const d = directives(buildCsp("abc", { NODE_ENV: "production" }));
    expect(d["script-src"]).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"]);
    expect(d["frame-ancestors"]).toEqual(["'none'"]);
    expect(d["object-src"]).toEqual(["'none'"]);
    expect(d["form-action"]).toEqual(["'self'"]);
    expect(d["base-uri"]).toEqual(["'self'"]);
    expect(d).toHaveProperty("upgrade-insecure-requests");
  });

  it("only allows eval in development", () => {
    expect(buildCsp("n", { NODE_ENV: "production" })).not.toContain("unsafe-eval");
    const dev = directives(buildCsp("n", { NODE_ENV: "development" }));
    expect(dev["script-src"]).toContain("'unsafe-eval'");
    expect(dev).not.toHaveProperty("upgrade-insecure-requests");
  });

  it("allows the configured LiveKit server for signalling", () => {
    const d = directives(buildCsp("n", { NODE_ENV: "production", LIVEKIT_URL: "wss://demo.example.com" }));
    expect(d["connect-src"]).toEqual(
      expect.arrayContaining(["'self'", "wss://demo.example.com", "https://demo.example.com", "wss://*.livekit.cloud"]),
    );
  });

  it("allows replays from the recording bucket only when recording is configured", () => {
    const none = directives(buildCsp("n", { NODE_ENV: "production" }));
    expect(none["media-src"]).toEqual(["'self'", "blob:"]);

    const r2 = directives(
      buildCsp("n", {
        NODE_ENV: "production",
        RECORDING_S3_BUCKET: "rec",
        RECORDING_S3_ENDPOINT: "https://acct.r2.cloudflarestorage.com/",
      }),
    );
    expect(r2["media-src"]).toContain("https://acct.r2.cloudflarestorage.com");

    const aws = directives(buildCsp("n", { NODE_ENV: "production", RECORDING_S3_BUCKET: "rec", RECORDING_S3_REGION: "eu-west-1" }));
    expect(aws["media-src"]).toContain("https://s3.eu-west-1.amazonaws.com");
  });

  it("ignores malformed URLs instead of emitting a broken policy", () => {
    const csp = buildCsp("n", { NODE_ENV: "production", LIVEKIT_URL: "not a url" });
    expect(csp).not.toContain("not a url");
    expect(csp).not.toContain("null");
  });
});
