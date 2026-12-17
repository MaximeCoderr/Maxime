"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ROUTINE_LIBRARY, ROUTINE_SAFETY, routineDuration, type Routine } from "@/lib/routines";
import { cn, formatDuration } from "@/lib/utils";

const CATEGORY_LABELS: Record<Routine["category"], string> = {
  stretch: "Desk & mobility",
  strength: "Strength",
  breathe: "Breathing",
  "wind-down": "Wind-down",
};

function formatTimer(seconds: number) {
  const total = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function RoutinePlayer({ initialRoutineId }: { initialRoutineId?: string }) {
  const [routineId, setRoutineId] = useState(
    ROUTINE_LIBRARY.some((routine) => routine.id === initialRoutineId)
      ? initialRoutineId!
      : ROUTINE_LIBRARY[0].id,
  );
  const routine = useMemo(
    () => ROUTINE_LIBRARY.find((item) => item.id === routineId) ?? ROUTINE_LIBRARY[0],
    [routineId],
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [remaining, setRemaining] = useState(routine.steps[0]?.seconds ?? 0);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);

  const audioRef = useRef<AudioContext | null>(null);
  const totalSeconds = routineDuration(routine);
  const step = routine.steps[Math.min(stepIndex, routine.steps.length - 1)];
  const elapsedBefore =
    routine.steps.slice(0, stepIndex).reduce((sum, item) => sum + item.seconds, 0) +
    Math.max(0, step.seconds - remaining);
  const ratio = completed ? 1 : Math.min(1, Math.max(0, elapsedBefore / totalSeconds));

  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference * (1 - ratio);

  useEffect(() => {
    if (!running || completed) return;
    const endAt = Date.now() + remaining * 1000;
    let advanced = false;

    const interval = window.setInterval(() => {
      const left = Math.max(0, (endAt - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0 && !advanced) {
        advanced = true;
        window.clearInterval(interval);
        advance();
      }
    }, 200);

    return () => window.clearInterval(interval);
    // `remaining` is intentionally read when the timer starts or resumes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, stepIndex, routineId, completed]);

  useEffect(() => {
    if (!running || !step || completed) return;
    if (voiceOn && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`${step.label}. ${step.cue}`);
      utterance.lang = "en-IN";
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
    if (soundOn) playTone(523);
    return () => {
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, running, routineId]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      audioRef.current?.close().catch(() => undefined);
    };
  }, []);

  function playTone(frequency: number) {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioRef.current) audioRef.current = new AudioCtor();
      const context = audioRef.current;
      if (context.state === "suspended") void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.4);
    } catch {
      // Audio is an enhancement; the timer still works without it.
    }
  }

  function advance() {
    if (stepIndex >= routine.steps.length - 1) {
      setRunning(false);
      setCompleted(true);
      setRemaining(0);
      if (soundOn) playTone(784);
      return;
    }
    const nextIndex = stepIndex + 1;
    setStepIndex(nextIndex);
    setRemaining(routine.steps[nextIndex].seconds);
  }

  function selectRoutine(next: Routine) {
    setRoutineId(next.id);
    setStepIndex(0);
    setRemaining(next.steps[0].seconds);
    setRunning(false);
    setCompleted(false);
    window.speechSynthesis?.cancel();
  }

  function goToStep(index: number) {
    const next = Math.max(0, Math.min(index, routine.steps.length - 1));
    setStepIndex(next);
    setRemaining(routine.steps[next].seconds);
    setCompleted(false);
    setRunning(false);
    window.speechSynthesis?.cancel();
  }

  function toggleRunning() {
    if (completed) {
      setCompleted(false);
      setStepIndex(0);
      setRemaining(routine.steps[0].seconds);
      setRunning(true);
      return;
    }
    if (running) {
      window.speechSynthesis?.cancel();
      setRunning(false);
      return;
    }
    setRunning(true);
  }

  function reset() {
    window.speechSynthesis?.cancel();
    setRunning(false);
    setCompleted(false);
    setStepIndex(0);
    setRemaining(routine.steps[0].seconds);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)] lg:items-start">
      <section className="space-y-2.5" aria-label="Routine library">
        <div className="mb-2 flex items-end justify-between gap-3">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              Guided routines
            </p>
            <h2 className="mt-1 font-display text-2xl tracking-tight">Choose your reset</h2>
          </div>
          <span className="pb-1 text-[0.68rem] text-[var(--muted)]">{ROUTINE_LIBRARY.length} sessions</span>
        </div>

        {ROUTINE_LIBRARY.map((item) => {
          const active = item.id === routine.id;
          const duration = routineDuration(item);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectRoutine(item)}
              aria-pressed={active}
              className={cn(
                "group w-full rounded-xl border p-3.5 text-left transition-all",
                active
                  ? "border-[var(--primary)]/45 bg-[var(--surface)] shadow-soft"
                  : "border-[var(--border)] bg-[var(--surface)]/60 hover:-translate-y-0.5 hover:bg-[var(--surface)] hover:shadow-soft",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-semibold"
                  style={{ backgroundColor: item.softColor ?? "#eee", color: item.color }}
                >
                  {item.minutes}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold tracking-tight">{item.title}</p>
                    {active ? (
                      <span className="flex size-4 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[0.72rem] leading-snug text-[var(--muted)]">
                    {item.subtitle}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[0.62rem] font-medium text-[var(--muted)]">
                    <span className="rounded-full bg-[var(--surface-2)] px-1.5 py-0.5">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <span className="rounded-full bg-[var(--surface-2)] px-1.5 py-0.5">
                      {formatDuration(duration)}
                    </span>
                    <span className="rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 capitalize">
                      {item.level}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5">
          <p className="text-[0.72rem] font-semibold">Need something different?</p>
          <p className="mt-1 text-[0.7rem] leading-relaxed text-[var(--muted)]">
            Ask for a routine shaped around an injury, chair, small space, or the energy you have
            right now.
          </p>
          <Link
            href="/chat?mode=move"
            className="mt-2.5 inline-flex items-center gap-1.5 text-[0.72rem] font-semibold text-[var(--primary)] hover:underline"
          >
            <MessageSquare className="size-3.5" />
            Ask Move &amp; Relax
          </Link>
        </div>
      </section>

      <section
        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-soft"
        aria-label="Guided timer"
      >
        <div
          className="relative px-5 pb-5 pt-5"
          style={{
            background: `radial-gradient(28rem 16rem at 50% -10%, color-mix(in srgb, ${routine.color} 14%, transparent), transparent 70%)`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
                {CATEGORY_LABELS[routine.category]} · {formatDuration(totalSeconds)}
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight">{routine.title}</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSoundOn((value) => !value)}
                className={cn(
                  "rounded-full p-2 transition-colors",
                  soundOn
                    ? "bg-[var(--primary)]/10 text-[var(--primary)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-2)]",
                )}
                aria-label={soundOn ? "Mute chimes" : "Enable chimes"}
                aria-pressed={soundOn}
              >
                {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              </button>
            </div>
          </div>

          <div className="mt-4 flex justify-center">
            <div className="relative size-[188px]">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="var(--surface-2)"
                  strokeWidth="7"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke={routine.color}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-300 ease-linear"
                />
              </svg>
              <div
                className="absolute inset-0 flex flex-col items-center justify-center text-center"
                role="timer"
                aria-live="off"
                aria-label={`${formatTimer(remaining)} remaining`}
              >
                {completed ? (
                  <>
                    <span className="flex size-10 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success)]">
                      <Check className="size-5" />
                    </span>
                    <p className="mt-2 text-sm font-semibold">Complete</p>
                    <p className="text-[0.66rem] text-[var(--muted)]">Well done.</p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-[2.5rem] leading-none tabular-nums tracking-tight">
                      {formatTimer(remaining)}
                    </p>
                    <p className="mt-1.5 text-[0.66rem] font-medium text-[var(--muted)]">
                      Step {stepIndex + 1} of {routine.steps.length}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {!completed && step ? (
            <div className="mt-2 text-center">
              <p className="text-base font-semibold tracking-tight">{step.label}</p>
              <p className="mx-auto mt-1 max-w-sm text-pretty text-[0.8rem] leading-relaxed text-[var(--muted)]">
                {step.cue}
              </p>
            </div>
          ) : (
            <div className="mt-2 text-center">
              <p className="text-base font-semibold tracking-tight">That&apos;s your reset.</p>
              <p className="mx-auto mt-1 max-w-sm text-[0.8rem] leading-relaxed text-[var(--muted)]">
                Drink some water, notice how you feel, and come back when you need another break.
              </p>
            </div>
          )}

          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => goToStep(stepIndex - 1)}
              disabled={stepIndex === 0 || completed}
              className="rounded-full border border-[var(--border)] p-2.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] disabled:opacity-35"
              aria-label="Previous step"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={toggleRunning}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--primary)] px-6 text-sm font-semibold text-[var(--primary-foreground)] shadow-soft transition-colors hover:bg-[var(--primary-strong)]"
            >
              {completed ? (
                <>
                  <RotateCcw className="size-4" />
                  Start again
                </>
              ) : running ? (
                <>
                  <Pause className="size-4 fill-current" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="size-4 fill-current" />
                  {stepIndex === 0 && remaining === routine.steps[0].seconds ? "Start" : "Resume"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={advance}
              disabled={completed}
              className="rounded-full border border-[var(--border)] p-2.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] disabled:opacity-35"
              aria-label="Next step"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 text-[0.68rem] font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              <RotateCcw className="size-3" /> Reset
            </button>
            <button
              type="button"
              onClick={() => {
                setVoiceOn((value) => !value);
                window.speechSynthesis?.cancel();
              }}
              aria-pressed={voiceOn}
              className={cn(
                "inline-flex items-center gap-1.5 text-[0.68rem] font-medium transition-colors",
                voiceOn ? "text-[var(--primary)]" : "text-[var(--muted)] hover:text-[var(--foreground)]",
              )}
            >
              <Volume2 className="size-3" />
              {voiceOn ? "Voice cues on" : "Voice cues off"}
            </button>
          </div>
        </div>

        <div className="border-t border-[var(--border)] bg-[var(--surface-2)]/40 px-4 py-3">
          <ol className="scrollbar-thin flex max-h-44 flex-col gap-0.5 overflow-y-auto">
            {routine.steps.map((item, index) => {
              const active = index === stepIndex && !completed;
              const done = completed || index < stepIndex;
              return (
                <li key={`${routine.id}-${index}`}>
                  <button
                    type="button"
                    onClick={() => goToStep(index)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[0.72rem] transition-colors",
                      active
                        ? "bg-[var(--surface)] font-semibold text-[var(--foreground)] shadow-soft"
                        : "text-[var(--muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--foreground)]",
                    )}
                    aria-current={active ? "step" : undefined}
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border text-[0.55rem] font-semibold",
                        done
                          ? "border-[var(--success)] bg-[var(--success)] text-white"
                          : "border-[var(--border)]",
                      )}
                    >
                      {done ? <Check className="size-2.5" strokeWidth={3} /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    <span className="tabular-nums text-[0.64rem]">{formatTimer(item.seconds)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="border-t border-[var(--border)] bg-[var(--warning-soft)]/50 px-4 py-3">
          <p className="text-[0.66rem] leading-relaxed text-[var(--warning)]">{ROUTINE_SAFETY}</p>
        </div>
      </section>
    </div>
  );
}
