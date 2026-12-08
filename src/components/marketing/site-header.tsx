import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { getSession } from "@/server/auth/session";
import { cn } from "@/lib/utils";

/** Marketing header. `dark` sits on the landing page's dark hero. */
export async function SiteHeader({ tone = "light" }: { tone?: "light" | "dark" }) {
  const session = await getSession();
  const dark = tone === "dark";
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-xl",
        dark ? "border-white/10 bg-neutral-950/90 text-white" : "border-border/60 bg-background/75",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4">
        <Logo />
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            asChild
            className={cn("hidden md:inline-flex", dark && "text-white/80 hover:bg-white/10 hover:text-white")}
          >
            <Link href="/#how-it-works">How it works</Link>
          </Button>
          <Button
            variant="ghost"
            asChild
            className={cn("hidden md:inline-flex", dark && "text-white/80 hover:bg-white/10 hover:text-white")}
          >
            <Link href="/#invitations">Invitations</Link>
          </Button>
          <Button
            variant="ghost"
            asChild
            className={cn("hidden md:inline-flex", dark && "text-white/80 hover:bg-white/10 hover:text-white")}
          >
            <Link href="/#pricing">Pricing</Link>
          </Button>
          {session ? (
            <Button asChild className={cn(dark && "bg-white text-neutral-950 hover:bg-white/90")}>
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild className={cn(dark && "text-white/80 hover:bg-white/10 hover:text-white")}>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild className={cn(dark && "bg-white text-neutral-950 hover:bg-white/90")}>
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
