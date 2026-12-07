/** Public-facing site details used by the landing, legal and SEO pages. */
export const SITE_NAME = "InstantLive";
export const SITE_TAGLINE = "Go live. Share a link. That's it.";
export const SITE_DESCRIPTION =
  "Stream live from your browser and share one link. Viewers watch instantly on any device: no account, no app. Guest lists, passcodes, replays and calendar invites built in.";

/** Absolute base URL for canonical links, the sitemap and social images. */
export function siteUrl(): string {
  return (process.env.APP_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Who runs the service and how to reach them, shown on the Terms and Privacy pages.
 * Set LEGAL_ENTITY_NAME and CONTACT_EMAIL in the environment before launch.
 */
export function legalDetails() {
  return {
    entity: process.env.LEGAL_ENTITY_NAME?.trim() || SITE_NAME,
    email: process.env.CONTACT_EMAIL?.trim() || null,
    jurisdiction: process.env.LEGAL_JURISDICTION?.trim() || null,
  };
}

/** Bump when the Terms or Privacy text changes in a way users should know about. */
export const LEGAL_UPDATED = "December 7, 2026";
