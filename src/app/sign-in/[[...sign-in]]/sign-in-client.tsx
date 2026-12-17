"use client";

import { SignIn } from "@clerk/nextjs";
import { useSignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { UI_MODE_LIST } from "@/lib/constants";
import { GitBranch } from "lucide-react";

export function SignInClient() {
  const { signIn } = useSignIn();

  const handleGitHubSignIn = async () => {
    await signIn.create({
      strategy: "oauth_github",
      redirectUrl: "/chat",
    });
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-[var(--border)] bg-[var(--surface-2)] p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="bg-hero-glow absolute inset-0" aria-hidden="true" />
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative">
          <Brand showTagline />
        </div>
        <div className="relative max-w-md">
          <h1 className="text-balance font-display text-4xl leading-[1.08] tracking-tight">
            Welcome back to your calmer, more capable day.
          </h1>
            <p className="mt-4 text-pretty text-[0.95rem] leading-relaxed text-[var(--muted)]">
              Pick up any conversation, keep your preferences, and move between everyday chat,
              coding, and building without losing context.
            </p>
            <ul className="mt-8 grid gap-2.5">
              {UI_MODE_LIST.map((mode) => (
              <li key={mode.id} className="flex items-center gap-2.5 text-sm">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: mode.color }}
                  aria-hidden="true"
                />
                <span className="font-medium">{mode.label}</span>
                <span className="text-[var(--muted)]">— {mode.blurb}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-[var(--muted)]">
          Private by default. Your conversations are tied to your account.
        </p>
      </section>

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
                <div className="h-[420px] w-full animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
              }
            >
              <SignIn />
            </Suspense>
            <div className="mt-6">
              <button
                onClick={handleGitHubSignIn}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-2)] transition-colors"
              >
                <GitBranch className="size-5" aria-hidden="true" />
                Continue with GitHub
              </button>
            </div>
            <p className="mt-6 text-center text-xs leading-relaxed text-[var(--muted)]">
              By continuing you agree to our{" "}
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
    </main>
  );
}
