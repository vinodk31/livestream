import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordForm, DeleteAccountForm, ProfileForm, RevokeSessionsForm } from "@/components/settings/settings-forms";
import { PLANS } from "@/lib/plans";
import { countActiveSessions } from "@/server/account/service";
import { requireUser } from "@/server/auth/session";
import { getReferralSummary } from "@/server/invites/service";
import { InviteFriends } from "@/components/settings/invite-friends";
import { Accent, PageHeader } from "@/components/app/page-header";

const SECTIONS = [
  ["profile", "Profile"],
  ["password", "Password"],
  ["sessions", "Devices"],
  ["invite", "Invite friends"],
  ["plan", "Plan"],
  ["delete", "Delete account"],
] as const;

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const [activeSessions, referrals] = await Promise.all([countActiveSessions(user.id), getReferralSummary(user.id)]);
  const plan = PLANS[user.plan];

  return (
    <div className="grid gap-8">
      <PageHeader
        title={
          <>
            Your <Accent>settings</Accent>
          </>
        }
        description="Manage your account and security."
      />
      <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-24 grid gap-0.5 text-sm">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="block rounded-full px-3.5 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="il-enter grid min-w-0 gap-6 [&>[id]]:scroll-mt-24" style={{ "--i": 1 } as React.CSSProperties}>
          <Card id="profile">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Your name is shown to viewers on your streams.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileForm name={user.name} email={user.email} />
            </CardContent>
          </Card>

          <Card id="password">
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>Changing it signs you out everywhere except here.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChangePasswordForm />
            </CardContent>
          </Card>

          <Card id="sessions">
            <CardHeader>
              <CardTitle>Devices</CardTitle>
              <CardDescription>Signed in somewhere you don&apos;t recognise? Sign out everywhere else.</CardDescription>
            </CardHeader>
            <CardContent>
              <RevokeSessionsForm otherDevices={Math.max(0, activeSessions - 1)} />
            </CardContent>
          </Card>

          <Card id="invite">
            <CardHeader>
              <CardTitle>Invite friends</CardTitle>
              <CardDescription>Know someone who streams events, services or classes? Invite them to HearthLive.</CardDescription>
            </CardHeader>
            <CardContent>
              <InviteFriends
                link={referrals.link}
                joined={referrals.joined.map((j) => ({ id: j.id, name: j.name }))}
                pending={referrals.pending.map((p) => ({ email: p.email, emailError: p.emailError }))}
              />
            </CardContent>
          </Card>

          <Card id="plan">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Plan <Badge variant="secondary">{plan.name}</Badge>
              </CardTitle>
              <CardDescription>Paid plans are coming soon.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
                <li>{plan.monthlyStreamHours} streaming hours per month</li>
                <li>Up to {plan.maxConcurrentViewers} viewers at once</li>
                <li>Up to {plan.maxStreams} streams</li>
                <li>Recordings kept {plan.recordingRetentionDays} days</li>
              </ul>
            </CardContent>
          </Card>

          <Card id="delete" className="border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Delete account</CardTitle>
              <CardDescription>
                Permanently deletes your account, streams, recordings and stats. This can&apos;t be undone.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DeleteAccountForm email={user.email} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
