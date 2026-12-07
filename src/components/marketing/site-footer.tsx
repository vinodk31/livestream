import Link from "next/link";
import { Logo } from "@/components/logo";
import { legalDetails } from "@/lib/site";

export function SiteFooter() {
  const { entity, email } = legalDetails();
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center">
        <div className="space-y-2">
          <Logo className="text-foreground" />
          <p>
            © {new Date().getFullYear()} {entity}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 sm:ml-auto">
          <Link href="/register" className="hover:text-foreground">Get started</Link>
          <Link href="/login" className="hover:text-foreground">Sign in</Link>
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          {email && (
            <a href={`mailto:${email}`} className="hover:text-foreground">Contact</a>
          )}
        </nav>
      </div>
    </footer>
  );
}
