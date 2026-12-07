/**
 * Content Security Policy, built per request with a fresh nonce (see src/proxy.ts).
 * Next.js reads the nonce from the request's CSP header and stamps it on its own scripts,
 * which is why every page renders dynamically (the root layout awaits connection()).
 *
 * Kept free of Node-only imports so the proxy and unit tests can both use it.
 */

/** Origin (scheme://host[:port]) of a URL, or null if it doesn't parse. */
function originOf(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw.trim());
    return url.origin === "null" ? `${url.protocol}//${url.host}` : url.origin;
  } catch {
    return null;
  }
}

type CspEnv = {
  NODE_ENV?: string;
  LIVEKIT_URL?: string;
  RECORDING_S3_ENDPOINT?: string;
  RECORDING_S3_REGION?: string;
  RECORDING_S3_BUCKET?: string;
};

/** Where replay MP4s are served from (signed S3/R2 links), if recording storage is set up. */
function recordingOrigin(env: CspEnv): string | null {
  if (!env.RECORDING_S3_BUCKET?.trim()) return null;
  const endpoint = originOf(env.RECORDING_S3_ENDPOINT);
  if (endpoint) return endpoint;
  const region = env.RECORDING_S3_REGION?.trim();
  return `https://s3.${!region || region === "auto" ? "us-east-1" : region}.amazonaws.com`;
}

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function buildCsp(nonce: string, env: CspEnv = process.env as CspEnv): string {
  const dev = env.NODE_ENV === "development";
  const unique = (xs: (string | null | false | undefined)[]) => [...new Set(xs.filter(Boolean) as string[])];

  // LiveKit: signalling over WSS plus an HTTPS settings/regions call. LiveKit Cloud may hand out
  // regional hostnames, so allow its domain as well as the configured one.
  const lkWs = originOf(env.LIVEKIT_URL);
  const lkHttp = originOf(env.LIVEKIT_URL?.replace(/^ws/, "http"));
  const recordings = recordingOrigin(env);

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": unique(["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", dev && "'unsafe-eval'"]),
    // React style props and Radix positioning use inline styles; styles can't run code.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": unique(["'self'", "blob:", "data:", "https://*.public.blob.vercel-storage.com"]),
    "media-src": unique(["'self'", "blob:", recordings]),
    "font-src": ["'self'"],
    "connect-src": unique([
      "'self'",
      lkWs,
      lkHttp,
      "wss://*.livekit.cloud",
      "https://*.livekit.cloud",
      dev && "ws:",
    ]),
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "manifest-src": ["'self'"],
  };

  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}
