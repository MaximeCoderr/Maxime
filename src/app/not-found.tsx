import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--background)]">
      <header className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
        <Brand href="/" />
        <Link
          href="/chat"
          className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[0.78rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
        >
          Open chat
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 pb-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--warning)]">
          <Compass className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
          404 · Off the map
        </p>
        <h1 className="text-balance mt-2 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
          This page took a different path.
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
          The link may be old, or the conversation may have been deleted. Your other chats are
          still where you left them.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-soft transition-colors hover:bg-[var(--primary-strong)]"
          >
            Back to chat <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/"
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--surface-2)]"
          >
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}
