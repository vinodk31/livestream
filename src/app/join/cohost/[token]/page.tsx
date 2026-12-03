import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AcceptCohostForm } from "@/components/invites/accept-cohost-form";
import { getCurrentUser } from "@/server/auth/session";
import { getCohostInvite } from "@/server/invites/service";

export const metadata: Metadata = { title: "Co-host invitation", robots: { index: false }, referrer: "no-referrer" };

export default async function CohostInvitePage({ params }: PageProps<"/join/cohost/[token]">) {
  const { token } = await params;
  const [invite, user] = await Promise.all([getCohostInvite(token), getCurrentUser()]);
  const here = `/join/cohost/${token}`;

  let body: React.ReactNode;
  if (!invite) {
    body = <CardDescription>This invitation isn&apos;t valid anymore. Ask the host to invite you again.</CardDescription>;
  } else if (!user) {
    body = (
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          Sign in or create a free account with <strong className="text-foreground">{invite.email}</strong> to accept.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/register?next=${encodeURIComponent(here)}&email=${encodeURIComponent(invite.email)}`}>Create account</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/login?next=${encodeURIComponent(here)}`}>Sign in</Link>
          </Button>
        </div>
      </div>
    );
  } else if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
    body = (
      <p className="text-sm text-muted-foreground">
        This invitation was sent to <strong className="text-foreground">{invite.email}</strong>, but you&apos;re signed in as{" "}
        <strong className="text-foreground">{user.email}</strong>. Sign out and use the invited address, or ask the host to invite
        this one.
      </p>
    );
  } else {
    body = <AcceptCohostForm token={token} accepted={invite.accepted} streamId={invite.streamId} />;
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted px-4 py-10">
      <Logo className="text-lg" />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">{invite ? `Co-host “${invite.title}”` : "Invitation"}</CardTitle>
          {invite && (
            <CardDescription>
              {invite.ownerName} invited you to help run this stream: open the studio, go live, and moderate chat.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>{body}</CardContent>
      </Card>
    </main>
  );
}
