import Link from "next/link";
import type { ReactNode } from "react";
import { Show } from "@clerk/nextjs";

const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

function AuthShow({ when, children }: { when: "signed-in" | "signed-out"; children: ReactNode }) {
  if (!hasClerk) return when === "signed-out" ? <>{children}</> : null;
  return <Show when={when}>{children}</AuthShow>;
}
import {
  ArrowRight,
  Brain,
  Check,
  HeartPulse,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import { Brand, BrandMark } from "@/components/brand";
import { ModeIcon } from "@/components/mode-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_TAGLINE, UI_MODE_LIST } from "@/lib/constants";

export const metadata = {
  title: {
    absolute: "LifePilot AI — one calm place for everyday conversations",
  },
};

function PrimaryCta({ className = "" }: { className?: string }) {
  return (
    <>
      <AuthShow when="signed-out">
        <Link
          href="/sign-up"
          className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-foreground)] shadow-soft transition-all hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] ${className}`}
        >
          Start free
          <ArrowRight className="size-4" />
        </Link>
      </AuthShow>
      <AuthShow when="signed-in">
        <Link
          href="/chat"
          className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-foreground)] shadow-soft transition-all hover:-translate-y-0.5 hover:bg-[var(--primary-strong)] ${className}`}
        >
          Open LifePilot
          <ArrowRight className="size-4" />
        </Link>
      </AuthShow>
    </>
  );
}

function TimerRing() {
  return (
    <div className="relative size-20">
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="5" />
        <circle
          cx="40"
          cy="40"
          r="34"
          fill="none"
          stroke="#5eead4"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="213.6"
          strokeDashoffset="58"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-lg leading-none text-white">04:12</span>
        <span className="mt-0.5 text-[0.52rem] uppercase tracking-[0.12em] text-white/60">left</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[var(--background)]">
      <header className="relative z-20">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand showTagline />
          <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--muted)] md:flex">
            <a href="#modes" className="transition-colors hover:text-[var(--foreground)]">
              General Chat
            </a>
            <a href="#privacy" className="transition-colors hover:text-[var(--foreground)]">
              Privacy
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <ThemeToggle compact />
            </div>
            <AuthShow when="signed-out">
              <Link
                href="/sign-in"
                className="hidden rounded-full px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)] sm:block"
              >
                Sign in
              </Link>
            </AuthShow>
            <AuthShow when="signed-in">
              <Link
                href="/chat"
                className="rounded-full px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
              >
                My chats
              </Link>
            </AuthShow>
            <PrimaryCta className="!px-4 !py-2 !text-[0.8rem]" />
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="bg-hero-glow absolute inset-0" aria-hidden="true" />
          <div className="bg-grid absolute inset-0 opacity-70" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pb-20 lg:pt-20">
            <div className="max-w-xl animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-[var(--muted)] shadow-soft">
                <span className="relative flex size-2">
                  <span className="absolute inset-0 animate-pulse-ring rounded-full bg-[var(--success)]/50" />
                  <span className="relative size-2 rounded-full bg-[var(--success)]" />
                </span>
                Local-first · no API key needed
              </span>
              <h1 className="text-balance mt-5 font-display text-[2.75rem] leading-[1.02] tracking-[-0.02em] sm:text-[3.6rem] lg:text-[4.1rem]">
                Life is a lot.
                <br />
                <span className="text-[var(--primary)]">Carry it with a copilot.</span>
              </h1>
              <p className="mt-5 max-w-lg text-pretty text-[0.98rem] leading-relaxed text-[var(--muted)]">
                One calm assistant for code that won&apos;t compile, dinner from what&apos;s left in
                the fridge, a money plan that feels realistic, and a five-minute reset when the day
                gets loud. Simple questions or genuinely complex ones.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <PrimaryCta />
                <a
                  href="#modes"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/70 px-5 py-3 text-sm font-semibold transition-colors hover:bg-[var(--surface)]"
                >
                  Meet the six modes
                </a>
              </div>
              <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.72rem] font-medium text-[var(--muted)]">
                <li className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-[var(--success)]" /> Private by default
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <MessageSquare className="size-3.5 text-[var(--primary)]" /> English &amp; Hindi
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Zap className="size-3.5 text-[var(--accent)]" /> Bring your own AI provider
                </li>
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-[35rem] animate-fade-up [animation-delay:120ms]">
              <div className="absolute -left-3 top-10 hidden rotate-[-7deg] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 shadow-lift sm:block">
                <p className="flex items-center gap-1.5 text-[0.64rem] font-semibold">
                  <span className="size-1.5 rounded-full bg-[#4f46e5]" /> Code · debug
                </p>
                <p className="mt-0.5 text-[0.6rem] text-[var(--muted)]">Fix a failing test</p>
              </div>
              <div className="absolute -right-2 bottom-24 z-10 hidden rotate-[6deg] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 shadow-lift sm:block">
                <p className="flex items-center gap-1.5 text-[0.64rem] font-semibold">
                  <span className="size-1.5 rounded-full bg-[#c2410c]" /> Cook · 20 min
                </p>
                <p className="mt-0.5 text-[0.6rem] text-[var(--muted)]">Use what you have</p>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-lift">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <BrandMark className="size-6 rounded-[0.5rem]" />
                    <div>
                      <p className="text-[0.72rem] font-semibold leading-none">LifePilot</p>
                      <p className="mt-1 flex items-center gap-1 text-[0.58rem] text-[var(--muted)]">
                        <span className="size-1 rounded-full bg-[#c2410c]" /> Cook mode
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wide text-[var(--warning)]">
                    Demo answer
                  </span>
                </div>

                <div className="space-y-3 px-4 py-4">
                  <div className="flex justify-end">
                    <p className="max-w-[80%] rounded-2xl rounded-br-md bg-[var(--surface-2)] px-3.5 py-2.5 text-[0.76rem] leading-relaxed">
                      I have rice, eggs, onion, and spinach. 20 minutes — what can I make?
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <BrandMark className="mt-0.5 size-5 shrink-0 rounded-[0.45rem]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.78rem] font-semibold">Quick pantry bowl</p>
                      <p className="mt-0.5 text-[0.68rem] text-[var(--muted)]">
                        20 minutes · serves 2 · one pan
                      </p>
                      <div className="mt-2.5 space-y-1.5">
                        {[
                          "Soften sliced onion in a little oil.",
                          "Add spinach, then scramble in the eggs.",
                          "Fold in cooked rice, season, and finish with lemon.",
                        ].map((step, index) => (
                          <div key={step} className="flex items-start gap-2">
                            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[0.52rem] font-bold text-[var(--primary)]">
                              {index + 1}
                            </span>
                            <p className="text-[0.7rem] leading-snug text-[var(--muted)]">{step}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {["More protein", "Dairy-free", "Quicker"].map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[0.58rem] font-medium text-[var(--muted)]"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-2.5">
                  <div className="flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[0.64rem] text-[var(--muted)]">
                    Ask a follow-up…
                  </div>
                  <span className="flex size-7 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
                    <ArrowRight className="size-3" />
                  </span>
                </div>
              </div>

              <div className="absolute -bottom-9 left-2 w-[15.5rem] -rotate-2 rounded-xl border border-white/10 bg-[#0b1a16] p-3.5 shadow-lift sm:left-6">
                <div className="flex items-center gap-3">
                  <TimerRing />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[0.58rem] uppercase tracking-[0.14em] text-white/50">
                      <Timer className="size-2.5" /> Move &amp; relax
                    </p>
                    <p className="mt-1 text-[0.76rem] font-semibold text-white">Desk reset</p>
                    <p className="mt-0.5 text-[0.6rem] leading-snug text-white/60">
                      Shoulder rolls · step 3 of 8
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[0.55rem] font-medium text-[#a7f3d0]">
                      <HeartPulse className="size-2.5" /> Voice cue on
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="modes" className="mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              One assistant · every conversation
            </p>
            <h2 className="text-balance mt-2 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              One chat for everything in your day.
            </h2>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-[var(--muted)]">
              General Chat understands what you need — cooking, travel, daily routines, earning,
              or just figuring things out — and responds accordingly. No mode switching required.
            </p>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {UI_MODE_LIST.map((mode) => (
              <div
                key={mode.id}
                className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift"
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-30"
                  style={{ backgroundColor: mode.color }}
                  aria-hidden="true"
                />
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex size-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: mode.softColor, color: mode.color }}
                  >
                    <ModeIcon name={mode.icon} className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight">{mode.label}</h3>
                    <p className="text-[0.64rem] text-[var(--muted)]">{mode.blurb}</p>
                  </div>
                </div>
                <p className="mt-3 text-[0.78rem] leading-relaxed text-[var(--muted)]">
                  {mode.description}
                </p>
                <div className="mt-3 rounded-lg bg-[var(--surface-2)]/70 px-2.5 py-2">
                  <p className="text-[0.58rem] font-semibold uppercase tracking-wide text-[var(--muted)]">
                    Try
                  </p>
                  <p className="mt-0.5 text-[0.7rem] leading-snug text-[var(--foreground)]">
                    “{mode.suggestions[0]}”
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-[var(--border)] bg-[var(--surface)]/50">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
            <div>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                Simple or complex
              </p>
              <h2 className="text-balance mt-2 font-display text-3xl leading-tight tracking-tight">
                Ask in your own words. Choose how deep to go.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--muted)]">
                A quick answer for a quick question. A structured plan when something actually
                matters. The <strong className="font-semibold text-[var(--foreground)]">Deep</strong>{" "}
                toggle asks LifePilot to slow down and show its working.
              </p>
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--warning)]">
                  <Brain className="size-4" />
                </span>
                <p className="text-[0.72rem] leading-relaxed text-[var(--muted)]">
                  Deep answers include a recommendation, a plan, trade-offs, and a clear next step.
                  No hidden chain-of-thought — just useful structure.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-[var(--muted)]">
                    Simple
                  </span>
                  <Sparkles className="size-3.5 text-[var(--primary)]" />
                </div>
                <p className="mt-3 text-[0.88rem] font-medium leading-relaxed">
                  “What can I cook with two eggs, rice, and half an onion?”
                </p>
                <p className="mt-2 text-[0.72rem] leading-relaxed text-[var(--muted)]">
                  A direct recipe with amounts, time, substitutions, and a food-safety note.
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-[var(--warning)]">
                    Complex
                  </span>
                  <Zap className="size-3.5 text-[var(--accent)]" />
                </div>
                <p className="mt-3 text-[0.88rem] font-medium leading-relaxed">
                  “Build a 30-day plan to get my first freelance client without quitting my job.”
                </p>
                <p className="mt-2 text-[0.72rem] leading-relaxed text-[var(--muted)]">
                  A week-by-week plan with a small offer, outreach script, pricing guardrails, and
                  what to test before scaling.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="movement" className="relative scroll-mt-16 overflow-hidden">
          <div className="bg-hero-glow absolute inset-0 opacity-70" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-16">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                <HeartPulse className="size-3 text-[var(--accent)]" />
                Not just another chat box
              </p>
              <h2 className="text-balance mt-2 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
                A guided timer for the five minutes you actually have.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--muted)]">
                LifePilot includes real, playable routines: a desk reset, a beginner full-body
                session, a five-minute breathing break, and an evening wind-down. Step-by-step
                timing, pause and resume, voice cues, and adaptations you can ask for.
              </p>
              <ul className="mt-4 grid gap-2 text-[0.8rem]">
                {[
                  "Timer keeps your place when life interrupts",
                  "Voice cues and chimes can be muted",
                  "Chair, low-energy, and injury-aware alternatives via chat",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                      <Check className="size-2.5" strokeWidth={3} />
                    </span>
                    <span className="text-[var(--muted)]">{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href="/move"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--foreground)] px-5 py-2.5 text-sm font-semibold text-[var(--background)] transition-transform hover:-translate-y-0.5"
                >
                  Try the routine timer
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/chat?mode=move"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--surface-2)]"
                >
                  Ask for an adapted routine
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-2xl border border-[var(--border)] bg-[#0a1814] p-5 text-white shadow-lift">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[0.6rem] uppercase tracking-[0.16em] text-white/50">
                      Guided session
                    </p>
                    <p className="mt-1 text-lg font-semibold">Five-minute calm</p>
                  </div>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[0.6rem] font-medium text-[#a7f3d0]">
                    Breathing
                  </span>
                </div>
                <div className="mt-5 flex items-center justify-center gap-7">
                  <TimerRing />
                  <div className="max-w-[12rem]">
                    <p className="text-[0.58rem] uppercase tracking-[0.14em] text-white/45">
                      Step 3 of 6
                    </p>
                    <p className="mt-1 text-base font-semibold">Box breathing</p>
                    <p className="mt-1 text-[0.7rem] leading-relaxed text-white/60">
                      Inhale 4 · hold 4 · exhale 4 · hold 4. Shorten the count if it feels strained.
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-center gap-2">
                  <span className="flex size-10 items-center justify-center rounded-full bg-[#2dd4bf] text-[#04201b]">
                    <PlayIcon />
                  </span>
                  <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[46%] rounded-full bg-[#2dd4bf]" />
                  </div>
                  <span className="text-[0.68rem] tabular-nums text-white/60">2:31</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-1.5">
                  {["Arrive", "Box breathing", "Body scan", "Choose a word", "Return"].map(
                    (label, index) => (
                      <div
                        key={label}
                        className={`rounded-lg px-2 py-1.5 text-center text-[0.58rem] ${
                          index === 1
                            ? "bg-[#2dd4bf]/20 font-semibold text-[#a7f3d0]"
                            : "bg-white/5 text-white/45"
                        }`}
                      >
                        {label}
                      </div>
                    ),
                  )}
                </div>
                <p className="mt-4 text-center text-[0.58rem] leading-relaxed text-white/35">
                  Stop if you feel pain, dizziness, or shortness of breath. Not medical advice.
                </p>
              </div>
              <div className="absolute -bottom-4 -right-3 rotate-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 shadow-lift">
                <p className="flex items-center gap-1 text-[0.6rem] font-semibold">
                  <HeartPulse className="size-3 text-[var(--accent)]" />
                  Move &amp; Relax
                </p>
                <p className="text-[0.55rem] text-[var(--muted)]">4 routines · 5–10 min</p>
              </div>
            </div>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-16 border-t border-[var(--border)]">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                Clear by design
              </p>
              <h2 className="text-balance mt-2 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
                Honest about what&apos;s real.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                No pretend “live AI” badge. No surprise costs. You always know which provider is
                answering and what happens to your data.
              </p>
            </div>

            <div className="mt-7 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
                <span className="flex size-9 items-center justify-center rounded-lg bg-[var(--warning-soft)] text-[var(--warning)]">
                  <Zap className="size-4" />
                </span>
                <h3 className="mt-3 text-sm font-semibold">Runs on your own machine</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-[var(--muted)]">
                  LifePilot defaults to a local model running on your PC through Ollama — no API
                  key and no per-message cost. If the local server is off, it falls back to clearly
                  labeled sample answers.
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
                <span className="flex size-9 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
                  <Lock className="size-4" />
                </span>
                <h3 className="mt-3 text-sm font-semibold">Your data, your call</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-[var(--muted)]">
                  Conversations are scoped to your account. Uploaded images are stored privately and
                  served only to you. Export or delete everything from settings.
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
                <span className="flex size-9 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                  <ShieldCheck className="size-4" />
                </span>
                <h3 className="mt-3 text-sm font-semibold">Guarded where it matters</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-[var(--muted)]">
                  Crisis support, safety disclaimers, moderation, prompt-injection defenses, rate
                  limits, and a clear line against harmful instructions.
                </p>
              </div>
            </div>

            <p className="mx-auto mt-5 max-w-xl text-center text-[0.68rem] leading-relaxed text-[var(--muted)]">
              {APP_TAGLINE} LifePilot is general information, not medical, legal, or financial advice.
              Read the{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--foreground)]">
                privacy policy
              </Link>{" "}
              and{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-[var(--foreground)]">
                terms
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="bg-hero-glow absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6">
            <BrandMark className="size-11 rounded-2xl" />
            <h2 className="text-balance mt-4 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              A calmer place to start.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--muted)]">
              Free during the preview. Bring your own AI provider when you&apos;re ready. Your
              conversations, preferences, and routines stay together.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <PrimaryCta />
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold transition-colors hover:bg-[var(--surface-2)]"
              >
                I already have an account
              </Link>
            </div>
            <div className="mt-5 flex items-center gap-2 text-[0.66rem] text-[var(--muted)]">
              <ThemeToggle compact />
              <span>Pick a theme that feels right.</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--background)]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Brand />
            <p className="mt-2 text-[0.68rem] text-[var(--muted)]">
              Built for the whole shape of everyday life. © {new Date().getFullYear()} LifePilot AI.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[0.72rem] font-medium text-[var(--muted)]">
            <a href="#modes" className="hover:text-[var(--foreground)]">
              Modes
            </a>
            <Link href="/chat" className="hover:text-[var(--foreground)]">
              Chat
            </Link>
            <Link href="/move" className="hover:text-[var(--foreground)]">
              Move &amp; Relax
            </Link>
            <Link href="/settings" className="hover:text-[var(--foreground)]">
              Settings
            </Link>
            <Link href="/privacy" className="hover:text-[var(--foreground)]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[var(--foreground)]">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M8 5.5v13l10-6.5-10-6.5Z" />
    </svg>
  );
}
