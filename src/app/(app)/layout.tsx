import { AppHeader } from "@/components/app/app-header";
import { VerifyEmailBanner } from "@/components/app/verify-email-banner";
import { requireUser } from "@/server/auth/session";
import { isTestLoginEnabled } from "@/server/auth/test-login";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="relative isolate flex min-h-svh flex-col bg-[oklch(0.985_0.006_60)]">
      {/* A faint, static ember wash at the top, echoing the landing page (no motion inside the app). */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 overflow-hidden">
        <div className="absolute -top-48 left-[12%] size-[480px] rounded-full bg-live/[0.07] blur-3xl" />
        <div className="absolute -top-40 right-[8%] size-[420px] rounded-full bg-amber-400/[0.12] blur-3xl" />
      </div>
      {isTestLoginEnabled() && (
        <div role="alert" className="bg-destructive px-4 py-1.5 text-center text-xs font-medium text-white">
          Test sign-in link is enabled. Remove TEST_LOGIN_KEY in Vercel before inviting real users.
        </div>
      )}
      <AppHeader user={user} />
      {!user.emailVerified && <VerifyEmailBanner email={user.email} />}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
