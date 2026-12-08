import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import type { CurrentUser } from "@/server/auth/session";
import { NavLinks, type NavItem } from "./nav-links";

export function AppHeader({ user }: { user: CurrentUser }) {
  const nav: NavItem[] = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/invitations", label: "Invitations" },
    { href: "/streams", label: "My Streams" },
    { href: "/settings", label: "Settings" },
    ...(user.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Logo />
        <nav aria-label="Main" className="hidden sm:block">
          <NavLinks items={nav} className="flex items-center gap-1 text-sm" />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-2 md:inline-flex" title={user.email}>
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-live to-amber-500 text-xs font-bold text-white uppercase"
            >
              {user.name.trim().charAt(0) || "?"}
            </span>
            <span className="max-w-40 truncate text-sm font-medium">{user.name}</span>
          </span>
          <form action={logoutAction}>
            <Button variant="ghost" size="sm" type="submit" className="rounded-full text-muted-foreground">
              <LogOut aria-hidden />
              Sign out
            </Button>
          </form>
        </div>
      </div>
      <nav aria-label="Main" className="sm:hidden">
        <NavLinks items={nav} className="flex gap-1 overflow-x-auto px-3 pb-2.5 text-sm" />
      </nav>
    </header>
  );
}
