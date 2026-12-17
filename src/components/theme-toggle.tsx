"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyTheme, readStoredTheme, subscribeToTheme, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "Dark", icon: Moon },
];

export function ThemeToggle({
  compact = false,
  onChange,
}: {
  compact?: boolean;
  onChange?: (theme: ThemePreference) => void;
}) {
  const storedTheme = useSyncExternalStore(subscribeToTheme, readStoredTheme, () => null);
  const theme = storedTheme ?? "system";

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      const stored = readStoredTheme();
      if (stored === "system" || stored === null) applyTheme("system");
    };
    media.addEventListener("change", onMediaChange);
    return () => media.removeEventListener("change", onMediaChange);
  }, []);

  function choose(next: ThemePreference) {
    applyTheme(next);
    onChange?.(next);
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1",
        compact && "p-0.5",
      )}
      role="group"
      aria-label="Color theme"
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => choose(option.value)}
            aria-pressed={active}
            title={`${option.label} theme`}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors",
              active
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
              compact && "px-2 py-1.5",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            <span className={cn(compact && "sr-only")}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
