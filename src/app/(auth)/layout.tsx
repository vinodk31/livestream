import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative isolate flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden bg-[oklch(0.985_0.006_60)] px-4 py-10">
      {/* Soft brand glow, matching the landing page. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="il-aurora -top-40 -left-32 size-[30rem] bg-live/15" />
        <div className="il-aurora -right-32 -bottom-40 size-[28rem] bg-amber-400/20 [animation-delay:-8s]" />
      </div>
      <Logo className="il-enter text-lg" />
      <div className="il-enter w-full max-w-sm [--i:1]">{children}</div>
    </div>
  );
}
