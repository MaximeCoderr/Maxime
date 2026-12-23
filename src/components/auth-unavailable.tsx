import Link from "next/link";

export function AuthUnavailable() {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
    >
      <h2 className="text-lg font-medium">Accounts are not set up yet</h2>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        Sign-in is turned off because the authentication keys are missing in this environment.
        Add <code className="font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
        <code className="font-mono">CLERK_SECRET_KEY</code> to enable it.
      </p>
      <Link
        href="/"
        className="text-sm font-medium underline underline-offset-2 hover:text-[var(--foreground)]"
      >
        Back to home
      </Link>
    </div>
  );
}
