import { legalDetails } from "@/lib/site";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Accent, PageHeader } from "@/components/app/page-header";
import { StreamForm } from "@/components/streams/stream-form";
import { requireUser } from "@/server/auth/session";
import { createStreamAction } from "../actions";

export const metadata: Metadata = { title: "New stream" };

export default async function NewStreamPage() {
  const user = await requireUser("/streams/new");
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <PageHeader
        back={{ href: "/streams", label: "My Streams" }}
        kicker="New stream"
        title={
          <>
            Set the <Accent>stage</Accent>
          </>
        }
        description="You'll get a link to share right away, and can go live whenever you're ready."
      />
      <Card className="il-enter" style={{ "--i": 1 } as React.CSSProperties}>
        <CardContent>
          <StreamForm mode="create" action={createStreamAction} hostName={user.name} contactEmail={legalDetails().email} />
        </CardContent>
      </Card>
    </div>
  );
}
