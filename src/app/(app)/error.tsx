"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--danger-soft)] text-[var(--danger)]">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <h1 className="text-balance mt-4 font-display text-2xl tracking-tight">
        Something interrupted this page.
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
        Your conversations are safe. Try again — if it keeps failing, reload the app or come back
        in a moment.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-soft transition-colors hover:bg-[var(--primary-strong)]"
        >
          <RotateCcw className="size-4" /> Try again
        </button>
        <Link
          href="/chat"
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--surface-2)]"
        >
          New chat
        </Link>
      </div>
      {error.digest ? (
        <p className="mt-5 font-mono text-[0.62rem] text-[var(--muted)]">Reference: {error.digest}</p>
      ) : null}
    </div>
  );
}
