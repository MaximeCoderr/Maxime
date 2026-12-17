import type { Metadata } from "next";
import { HeartPulse, Sparkles, Timer } from "lucide-react";
import { RoutinePlayer } from "@/components/move/routine-player";
import { ROUTINE_LIBRARY, routineDuration } from "@/lib/routines";
import { formatDuration } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Move & Relax",
  description:
    "Guided stretch, strength, breathing, and wind-down routines with a gentle timer and voice cues.",
};

export default async function MovePage({
  searchParams,
}: {
  searchParams: Promise<{ routine?: string }>;
}) {
  const { routine } = await searchParams;
  const totalMinutes = Math.round(
    ROUTINE_LIBRARY.reduce((sum, item) => sum + routineDuration(item), 0) / 60,
  );

  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <div className="bg-hero-glow">
        <div className="mx-auto w-full max-w-5xl px-4 pb-6 pt-7 sm:px-6 sm:pt-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                <HeartPulse className="size-3 text-[var(--accent)]" />
                Move &amp; Relax
              </p>
              <h1 className="text-balance mt-1.5 font-display text-[2.2rem] leading-[1.06] tracking-tight sm:text-[2.7rem]">
                A small reset, guided one breath at a time.
              </h1>
              <p className="mt-3 max-w-xl text-pretty text-sm leading-relaxed text-[var(--muted)]">
                Choose a session and let the timer lead. Every routine works in a small space, with
                no equipment, and can be paused whenever you need. Voice cues are on by default.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                <p className="text-lg font-semibold tabular-nums">{ROUTINE_LIBRARY.length}</p>
                <p className="text-[0.6rem] uppercase tracking-wide text-[var(--muted)]">Routines</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                <p className="text-lg font-semibold tabular-nums">{totalMinutes}</p>
                <p className="text-[0.6rem] uppercase tracking-wide text-[var(--muted)]">Minutes</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                <p className="flex items-center justify-center gap-1 text-lg font-semibold">
                  <Timer className="size-4 text-[var(--primary)]" />
                  0
                </p>
                <p className="text-[0.6rem] uppercase tracking-wide text-[var(--muted)]">Equipment</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-6">
        <RoutinePlayer initialRoutineId={routine} />

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: "Pause without losing progress",
              body: "The timer keeps your exact place. Stop for a message, a child, or a breath, then resume when you're ready.",
            },
            {
              title: "Voice and chimes can be turned off",
              body: "Prefer quiet? Mute the chimes and voice cues. The visual timer and step list still guide you.",
            },
            {
              title: "Ask for an adapted version",
              body: "Use Move & Relax chat for chair-only, desk-friendly, low-energy, or injury-aware modifications.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-soft"
            >
              <Sparkles className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              <p className="mt-2 text-[0.8rem] font-semibold tracking-tight">{item.title}</p>
              <p className="mt-1 text-[0.72rem] leading-relaxed text-[var(--muted)]">{item.body}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-[0.66rem] leading-relaxed text-[var(--muted)]">
          Sessions total {formatDuration(
            ROUTINE_LIBRARY.reduce((sum, item) => sum + routineDuration(item), 0),
          )}{" "}
          across four routines. Movement guidance is general information, not medical advice.
        </p>
      </div>
    </div>
  );
}
