import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage } from "@/components/marketing/legal-page";
import { PLANS } from "@/lib/plans";
import { legalDetails } from "@/lib/site";
import { AUDIT_IP_RETENTION_DAYS } from "@/server/maintenance";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What InstantLive collects, why, who processes it, and how long we keep it.",
  alternates: { canonical: "/privacy" },
};

const PROCESSORS = [
  ["Vercel", "Hosting the website and app; storing stream thumbnails (Vercel Blob)", "United States, global edge network"],
  ["Neon", "Database for accounts, streams, guest lists and logs", "United States"],
  ["LiveKit", "Carrying live video, audio and chat between hosts and viewers; recording streams", "Global"],
  ["Cloudflare R2", "Storing stream recordings until they expire", "Global"],
  ["Resend", "Sending account emails, codes and invitations", "United States"],
  ["Upstash", "Short-lived counters that stop abuse (rate limiting)", "United States"],
];

// Plain-language draft that matches what the app actually stores (src/server/db/schema.ts).
// Have it reviewed by a lawyer before launch, and keep it in sync when data handling changes.
export default function Page() {
  const { entity } = legalDetails();
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains what personal data {entity} (&quot;we&quot;) collects when you use InstantLive, why,
        who helps us process it, and the choices you have. We collect as little as we need to run live streams, we
        don&apos;t show ads, and we don&apos;t sell personal data.
      </p>

      <h2>What we collect</h2>
      <h3>If you create an account (hosts)</h3>
      <ul>
        <li><strong>Account details:</strong> your name, email address, and a securely hashed password (we never store the password itself).</li>
        <li><strong>Streams:</strong> titles, descriptions, thumbnails, schedules, privacy settings and a hashed passcode if you set one.</li>
        <li><strong>Recordings</strong> of your streams, if recording is on.</li>
        <li><strong>Guest lists and co-hosts:</strong> the names and email addresses you add so we can send invitations for you.</li>
        <li><strong>Security data:</strong> the IP address and browser type for each signed-in session, and a log of security-relevant actions (such as sign-ins, password changes, deleting a stream, or inviting a co-host by email).</li>
      </ul>
      <h3>If you watch a stream (viewers)</h3>
      <ul>
        <li><strong>Viewing statistics:</strong> when you joined and left, your device type (phone, tablet, desktop) and country. These are tied to a random ID, not to your identity, and we don&apos;t store your IP address with them. If you used a personal invite link, the host can see that that invitation was used.</li>
        <li><strong>Your display name</strong> if you chat. Chat messages are delivered live and <strong>are not stored</strong> by us.</li>
        <li><strong>Reports:</strong> if you report a stream we store the reason and details you give, plus a one-way hash of your IP address to limit abuse. We can&apos;t turn the hash back into your IP address.</li>
      </ul>
      <p>
        Live video, audio and chat pass through LiveKit&apos;s servers so they can reach viewers. Your browser also
        connects directly to those servers, which see your IP address as any website would.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>To provide the service: sign you in, run your streams, deliver invitations, and keep recordings until they expire. (Performance of our contract with you.)</li>
        <li>To keep the service safe: prevent abuse, investigate reports, and secure accounts. (Our legitimate interest in protecting users and the service.)</li>
        <li>To show hosts how their streams went, using the anonymous viewing statistics above. (Legitimate interest.)</li>
        <li>To meet legal obligations, such as responding to lawful requests.</li>
      </ul>
      <p>We only send email you need: verification and password-reset codes, invitations a host asked us to send, and important notices about the service. No marketing email without your permission.</p>

      <h2>Cookies</h2>
      <p>We only use cookies that are strictly necessary for the service. There are no advertising or analytics cookies.</p>
      <table className="w-full text-sm">
        <thead>
          <tr><th>Cookie</th><th>Purpose</th><th>Lasts</th></tr>
        </thead>
        <tbody>
          <tr><td><code>__Host-il_at</code></td><td>Keeps you signed in (short-lived access token)</td><td>15 minutes</td></tr>
          <tr><td><code>__Host-il_rt</code></td><td>Renews your sign-in securely</td><td>30 days</td></tr>
          <tr><td><code>il_pass_…</code></td><td>Remembers that you entered a stream&apos;s passcode</td><td>7 days</td></tr>
          <tr><td><code>il_inv_…</code></td><td>Remembers your personal invitation to an invite-only stream</td><td>90 days</td></tr>
        </tbody>
      </table>

      <h2>Who processes data for us</h2>
      <p>We use these providers to run InstantLive. They process data only on our instructions and under data-processing terms.</p>
      <table className="w-full text-sm">
        <thead>
          <tr><th>Provider</th><th>What for</th><th>Where</th></tr>
        </thead>
        <tbody>
          {PROCESSORS.map(([name, what, where]) => (
            <tr key={name}><td className="font-medium">{name}</td><td>{what}</td><td>{where}</td></tr>
          ))}
        </tbody>
      </table>
      <p>
        Some of these providers process data outside your country, including in the United States. Where the law
        requires it, these transfers are covered by appropriate safeguards such as the European Commission&apos;s
        Standard Contractual Clauses.
      </p>
      <p>We don&apos;t share personal data with anyone else unless the law requires it or it&apos;s needed to protect someone&apos;s safety.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account, streams, guest lists and viewing statistics: until you delete them or your account.</li>
        <li>Recordings: {PLANS.free.recordingRetentionDays} days on the free plan (longer on paid plans), then deleted automatically. You can delete them sooner.</li>
        <li>Sign-in sessions: until you sign out or they expire (at most 30 days), then removed within a day.</li>
        <li>Email codes: 15 minutes, removed within a day after that.</li>
        <li>IP addresses in security logs: {AUDIT_IP_RETENTION_DAYS} days. When an account is deleted, its security log entries are kept but unlinked from it; entries about an invitation or an administrator action may still contain the email address involved.</li>
        <li>Reports: as long as needed to handle them and to prevent repeat abuse.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, delete or export your personal data,
        and to object to or restrict how we use it. You can update your name and delete your account (with all its
        streams and recordings) yourself in <Link href="/settings">Settings</Link>. For anything else, including a
        guest who wants their name or email removed from a host&apos;s list, email <ContactEmail />. We&apos;ll respond
        within 30 days. You can also complain to your local data protection authority.
      </p>

      <h2>Children</h2>
      <p>InstantLive accounts are not for children under 16. If you believe a child has given us personal data, contact us and we will delete it.</p>

      <h2>Security</h2>
      <p>
        We use encrypted connections everywhere, hash passwords with Argon2, keep recordings in a private bucket behind
        short-lived links, rate-limit sensitive actions, and log security events. No system is perfectly secure; if
        you find a vulnerability, please tell us at <ContactEmail />.
      </p>

      <h2>Changes</h2>
      <p>We&apos;ll update this page when our practices change, and tell you by email or in the app about material changes.</p>

      <h2>Contact</h2>
      <p>{entity} is responsible for your data. Questions or requests: <ContactEmail />.</p>
    </LegalPage>
  );
}
