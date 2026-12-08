import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Accent, PageHeader } from "@/components/app/page-header";
import { StreamForm } from "@/components/streams/stream-form";
import { requireUser } from "@/server/auth/session";
import { createStreamAction } from "../../streams/actions";

export const metadata: Metadata = { title: "New invitation" };

/** Same event details as a new stream; afterwards the host lands on the invitation designer. */
export default async function NewInvitationPage() {
  await requireUser("/invitations/new");
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <PageHeader
        back={{ href: "/invitations", label: "Invitations" }}
        kicker="New invitation"
        title={
          <>
            What are we <Accent>celebrating?</Accent>
          </>
        }
        description="Start with the event. Next you'll pick a card design, add the venue and invite guests, in person or online."
      />
      <Card className="il-enter" style={{ "--i": 1 } as React.CSSProperties}>
        <CardContent>
          <StreamForm mode="create" action={createStreamAction} next="invitation" submitLabel="Continue to invitation" />
        </CardContent>
      </Card>
    </div>
  );
}
