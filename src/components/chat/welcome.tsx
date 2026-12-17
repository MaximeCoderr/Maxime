"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { type ModeId } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Welcome({
  userName,
  mode,
  onModeChange,
  onPrompt,
  demo,
}: {
  userName: string | null;
  mode: ModeId;
  onModeChange: (mode: ModeId) => void;
  onPrompt: (prompt: string) => void;
  demo: boolean;
}) {
  const firstName = userName?.split(" ")[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center pt-16 px-4">
      <div className="flex flex-col items-center justify-center text-center max-w-xl">
        <div className="inline-flex items-center justify-center size-20 rounded-full bg-[#1a1a1a] border border-[var(--border)] mb-8">
          <Sparkles className="size-10 text-[var(--primary)]" />
        </div>
        <h1 className="text-balance text-[1.5rem] leading-[1.2] tracking-tight font-semibold text-[var(--foreground)]">
          Good to see you,{firstName ? (
            <span className="text-[var(--primary)]">{", " + firstName}</span>
          ) : (
            ""
          )}. What&apos;s next?
        </h1>
        <p className="mt-3 text-[0.9rem] leading-relaxed text-[var(--muted)]">
          Ask anything — simple or complicated
        </p>
      </div>
    </div>
  );
}
