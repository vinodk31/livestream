import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth/register-form";
import { safeRedirectPath } from "@/lib/utils";
import { findReferrer, signupIsInviteOnly } from "@/server/invites/service";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const refCode = one(sp.ref)?.slice(0, 16);
  const referrer = await findReferrer(refCode);
  const next = one(sp.next) ? safeRedirectPath(one(sp.next)) : undefined;
  const email = one(sp.email)?.slice(0, 320);
  const inviteOnly = signupIsInviteOnly();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>Go live in minutes. Your viewers never need an account.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {referrer ? (
          <p className="rounded-lg border bg-muted/50 px-3 py-2 text-sm">
            <strong>{referrer.name}</strong> invited you to InstantLive.
          </p>
        ) : inviteOnly ? (
          <p className="rounded-lg border border-warning/50 bg-warning/10 px-3 py-2 text-sm">
            Sign-up is invite-only right now. Use an invite link, or the email address you were invited at.
          </p>
        ) : null}
        <RegisterForm refCode={referrer ? refCode : undefined} next={next} email={email} />
      </CardContent>
      <CardFooter className="flex-col gap-3 text-center text-sm text-muted-foreground">
        <p>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
        <p className="text-xs">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </CardFooter>
    </Card>
  );
}
