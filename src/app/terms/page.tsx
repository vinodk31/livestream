import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage } from "@/components/marketing/legal-page";
import { PLANS } from "@/lib/plans";
import { legalDetails } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using InstantLive to stream and watch.",
  alternates: { canonical: "/terms" },
};

// Plain-language draft written for this product. Have it reviewed by a lawyer for your
// jurisdiction before relying on it, and set LEGAL_ENTITY_NAME, CONTACT_EMAIL and LEGAL_JURISDICTION.
export default function Page() {
  const { entity, jurisdiction } = legalDetails();
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms are an agreement between you and {entity} (&quot;we&quot;, &quot;us&quot;) about your use of
        InstantLive, the website and service for streaming live video to people through a shareable link. By creating
        an account or watching a stream you agree to them. If you don&apos;t agree, please don&apos;t use the service.
      </p>

      <h2>1. The service</h2>
      <p>
        InstantLive lets a host broadcast live video and audio from a browser or streaming software, share a link,
        chat with viewers, and keep a recording for a limited time. Viewers can watch without an account. The service
        is currently offered free of charge as a beta: features and limits may change, and it may occasionally be
        unavailable while we improve it.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>You must be at least 16 years old, or the age of digital consent where you live if that is higher, to create an account.</li>
        <li>Give us a real email address and keep your password to yourself. You are responsible for activity on your account.</li>
        <li>Tell us promptly at <ContactEmail /> if you think someone else has accessed your account.</li>
        <li>You can delete your account at any time from Settings. Deleting it removes your streams, guest lists and recordings.</li>
      </ul>

      <h2>3. Your content</h2>
      <p>
        You own what you stream, say in chat, and upload (such as thumbnails). You give us a limited, worldwide,
        non-exclusive licence to host, transmit, record, store and display that content only as needed to run the
        service for you and your viewers. This licence ends when you delete the content or your account, except for
        copies we must keep for legal reasons or that were already removed from active systems as part of normal backups.
      </p>

      <h2>4. Rules for streaming and chatting</h2>
      <p>You agree not to use InstantLive to stream, share or do anything that:</p>
      <ul>
        <li>is illegal, or promotes or helps with illegal activity;</li>
        <li>sexually exploits or endangers children, in any way;</li>
        <li>contains sexual content, graphic violence, or self-harm content;</li>
        <li>harasses, threatens, bullies or incites hatred against people or groups;</li>
        <li>infringes someone else&apos;s copyright, trademark, privacy or other rights, including rebroadcasting sports, films or TV you don&apos;t have rights to;</li>
        <li>records or broadcasts people where the law requires their consent and you don&apos;t have it;</li>
        <li>is spam, a scam, or impersonates someone;</li>
        <li>tries to get around plan limits, access controls or rate limits, probes or attacks our systems, or interferes with other users.</li>
      </ul>
      <p>
        As a host you are responsible for your stream and for following the laws that apply to it, including telling
        the people you film that they are being streamed and recorded.
      </p>

      <h2>5. Privacy controls are not a guarantee</h2>
      <p>
        Unlisted, passcode and invite-only streams make it harder for people you didn&apos;t invite to watch, but
        anyone who can watch can also screen-record or share what they see, and links can be forwarded. Don&apos;t
        stream anything you couldn&apos;t accept being seen by others.
      </p>

      <h2>6. Reports and enforcement</h2>
      <p>
        Anyone can report a stream. We may review streams, remove content, disable streams or suspend accounts that
        break these terms or put others at risk, with or without notice where the situation requires it. We may also
        report illegal content to the authorities. If you think we made a mistake, contact us at <ContactEmail />.
      </p>

      <h2>7. Limits and changes to the service</h2>
      <p>
        Free accounts currently have limits, including {PLANS.free.maxConcurrentViewers} viewers at a time,{" "}
        {PLANS.free.monthlyStreamHours} streaming hours a month, and recordings kept for{" "}
        {PLANS.free.recordingRetentionDays} days. Recordings are deleted automatically when their retention period
        ends; download anything you want to keep. If we introduce paid plans we will tell you before any charge
        applies to you, and nothing you have will be charged without your agreement.
      </p>

      <h2>8. Ending your use</h2>
      <p>
        You can stop using InstantLive and delete your account whenever you like. We may suspend or end your access if
        you seriously or repeatedly break these terms, if we are required to by law, or if we stop offering the
        service, in which case we will give you reasonable notice where we can so you can download your recordings.
      </p>

      <h2>9. Disclaimers</h2>
      <p>
        Live video depends on your connection, device and third-party networks. The service is provided &quot;as
        is&quot; and &quot;as available&quot;: we don&apos;t promise it will be uninterrupted, error-free, or that
        every stream or recording will succeed. Please don&apos;t rely on InstantLive as the only way to capture an
        event that can&apos;t be repeated.
      </p>

      <h2>10. Liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect, incidental, special or consequential losses, or
        for lost data, profits or opportunities, and our total liability to you for any claim about the service is
        limited to the greater of the amount you paid us in the 12 months before the claim or 50 US dollars. Nothing
        in these terms limits liability that cannot be limited by law, or your rights as a consumer where you live.
      </p>
      <p>
        You agree to cover reasonable costs we incur because of a claim by someone else that results from your content
        or your breach of these terms.
      </p>

      <h2>11. Changes to these terms</h2>
      <p>
        We may update these terms as the service changes. If a change materially affects you we will tell you by
        email or in the app before it takes effect. Continuing to use InstantLive after that means you accept the
        updated terms.
      </p>

      <h2>12. Law and disputes</h2>
      <p>
        These terms are governed by the laws of {jurisdiction ?? `the place where ${entity} is established`}, without
        regard to conflict-of-law rules. Before starting any formal dispute, please contact us so we can try to resolve
        it informally.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these terms: <ContactEmail />. Our <Link href="/privacy">Privacy Policy</Link> explains how we
        handle personal data.
      </p>
    </LegalPage>
  );
}
