"use client";

import { SignUp } from "@clerk/nextjs";
import { useSignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { UI_MODE_LIST } from "@/lib/constants";
import { GitBranch } from "lucide-react";

export function SignUpClient() {
  const { signUp } = useSignUp();

  const handleGitHubSignUp = async () => {
    await signUp.create({
      strategy: "oauth_github",
    });
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <section className="flex flex-col">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Brand />
          <Link
            href="/"
            className="text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            Home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-16 pt-6 lg:p-10">
          <div className="w-full max-w-[26rem] animate-fade-up">
            <div className="mb-6 hidden lg:block">
              <Brand />
            </div>
            <Suspense
              fallback={
                <div className="h-[480px] w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
              }
            >
              <SignUp />
            </Suspense>
            <div className="mt-6">
              <button
                onClick={handleGitHubSignUp}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-2)] transition-colors"
              >
                <GitBranch className="size-5" aria-hidden="true" />
                Continue with GitHub
              </button>
            </div>
            <p className="mt-6 text-center text-xs leading-relaxed text-[var(--muted)]">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-[var(--foreground)]">
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="underline underline-offset-2 hover:text-[var(--foreground)]"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="relative hidden overflow-hidden border-l border-[var(--border)] bg-[var(--surface-2)] p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="bg-hero-glow absolute inset-0" aria-hidden="true" />
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative flex justify-end">
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
            Free during the preview
          </span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-balance font-display text-4xl leading-[1.08] tracking-tight">
            One place for the whole shape of your day.
          </h1>
          <p className="mt-4 text-pretty text-[0.95rem] leading-relaxed text-[var(--muted)]">
            LifePilot keeps the thread between your everyday chats, your code, and your projects.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-2.5">
            {UI_MODE_LIST.map((mode) => (
              <div
                key={mode.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3"
              >
                <span
                  className="mb-1.5 block size-2 rounded-full"
                  style={{ backgroundColor: mode.color }}
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">{mode.label}</p>
                <p className="mt-0.5 text-xs leading-snug text-[var(--muted)]">{mode.blurb}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-[var(--muted)]">
          No credit card required. The local model runs on your own machine — no API key.
        </p>
      </section>
    </main>
  );
}
