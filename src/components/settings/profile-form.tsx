"use client";

import { useSyncExternalStore, useState } from "react";
import { useRouter } from "next/navigation";
import * as Switch from "@radix-ui/react-switch";
import { Check, Loader2, Monitor, Moon, Save, Sun } from "lucide-react";
import { toast } from "sonner";
import { DIET_OPTIONS, LANGUAGE_OPTIONS, LEVEL_OPTIONS } from "@/lib/constants";
import { applyTheme, readStoredTheme, subscribeToTheme, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { UserProfileData } from "@/types/chat";

const THEME_CHOICES: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  { value: "system", label: "System", description: "Follow this device", icon: Monitor },
  { value: "light", label: "Light", description: "Warm and bright", icon: Sun },
  { value: "dark", label: "Dark", description: "Easy at night", icon: Moon },
];

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-[0.78rem] font-semibold">
        {label}
      </label>
      {hint ? <p className="mt-0.5 text-[0.7rem] leading-relaxed text-[var(--muted)]">{hint}</p> : null}
      <div className="mt-2">{children}</div>
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--primary)]/50 focus:bg-[var(--surface)] focus:ring-2 focus:ring-[var(--ring)]/20";

export function ProfileForm({ initialProfile }: { initialProfile: UserProfileData }) {
  const router = useRouter();
  const [form, setForm] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  // The theme in local storage is what is currently applied on this device.
  // It can differ from the saved profile until the next save, so show that one.
  const storedTheme = useSyncExternalStore(subscribeToTheme, readStoredTheme, () => null);
  const activeTheme = storedTheme ?? form.theme;

  const diets = Array.from(new Set([...DIET_OPTIONS, form.diet].filter(Boolean)));

  function set<K extends keyof UserProfileData>(key: K, value: UserProfileData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.displayName,
          language: form.language,
          skillLevel: form.skillLevel,
          diet: form.diet,
          fitnessLevel: form.fitnessLevel,
          goals: form.goals,
          customInstructions: form.customInstructions,
          theme: activeTheme,
          voiceEnabled: form.voiceEnabled,
          onboardingComplete: true,
        }),
      });
      const data = (await response.json()) as { error?: string; profile?: UserProfileData };
      if (!response.ok || !data.profile) {
        throw new Error(data.error || "Your settings could not be saved.");
      }
      setForm(data.profile);
      applyTheme(data.profile.theme);
      toast.success("Settings saved");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-5"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">About you</h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Used to shape answers without repeating yourself.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="display-name" hint="What LifePilot should call you.">
            <input
              id="display-name"
              value={form.displayName}
              onChange={(event) => set("displayName", event.target.value)}
              maxLength={60}
              autoComplete="name"
              placeholder="Your name"
              className={inputClass}
            />
          </Field>

          <Field label="Reply language" htmlFor="language" hint="Auto follows the language you write in.">
            <div id="language" className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-2)] p-1">
              {LANGUAGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => set("language", option.value)}
                  aria-pressed={form.language === option.value}
                  className={cn(
                    "rounded-lg px-2 py-1.5 text-[0.72rem] font-medium transition-colors",
                    form.language === option.value
                      ? "bg-[var(--surface)] text-[var(--foreground)] shadow-soft"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                  title={option.description}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Coding level" htmlFor="skill-level" hint="Adjusts how much code detail you get.">
            <select
              id="skill-level"
              value={form.skillLevel}
              onChange={(event) => set("skillLevel", event.target.value as UserProfileData["skillLevel"])}
              className={inputClass}
            >
              {LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Movement level" htmlFor="fitness-level" hint="Used for workouts and stretches.">
            <select
              id="fitness-level"
              value={form.fitnessLevel}
              onChange={(event) =>
                set("fitnessLevel", event.target.value as UserProfileData["fitnessLevel"])
              }
              className={inputClass}
            >
              {LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Food preference" htmlFor="diet" hint="Recipes will respect this by default.">
            <select
              id="diet"
              value={form.diet}
              onChange={(event) => set("diet", event.target.value)}
              className={inputClass}
            >
              {diets.map((diet) => (
                <option key={diet} value={diet}>
                  {diet}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
        <h2 className="text-sm font-semibold">What you&apos;re working on</h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Optional context that makes plans more realistic.
        </p>
        <div className="mt-5 grid gap-4">
          <Field
            label="Goals"
            htmlFor="goals"
            hint="For example: get my first freelance client, cook more at home, build a morning routine."
          >
            <textarea
              id="goals"
              value={form.goals}
              onChange={(event) => set("goals", event.target.value)}
              maxLength={800}
              rows={3}
              placeholder="A few goals or constraints you want me to remember…"
              className={cn(inputClass, "resize-y leading-relaxed")}
            />
          </Field>

          <Field
            label="Custom instructions"
            htmlFor="custom-instructions"
            hint="Stable preferences only. Never add passwords, tokens, or sensitive identity numbers."
          >
            <textarea
              id="custom-instructions"
              value={form.customInstructions}
              onChange={(event) => set("customInstructions", event.target.value)}
              maxLength={1200}
              rows={4}
              placeholder="For example: keep answers short, use metric units, avoid jargon, always give a checklist."
              className={cn(inputClass, "resize-y leading-relaxed")}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
        <h2 className="text-sm font-semibold">Appearance and voice</h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Voice input is available in the composer. This setting controls read-aloud controls on replies.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-[0.78rem] font-semibold">Theme</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {THEME_CHOICES.map((choice) => {
                const Icon = choice.icon;
                const active = activeTheme === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    onClick={() => {
                      set("theme", choice.value);
                      applyTheme(choice.value);
                    }}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-left transition-colors",
                      active
                        ? "border-[var(--primary)]/50 bg-[var(--primary)]/5"
                        : "border-[var(--border)] hover:bg-[var(--surface-2)]",
                    )}
                  >
                    <Icon className="size-4 text-[var(--muted)]" aria-hidden="true" />
                    <span className="text-[0.74rem] font-semibold">{choice.label}</span>
                    <span className="text-[0.64rem] leading-snug text-[var(--muted)]">
                      {choice.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[0.78rem] font-semibold">Read replies aloud</p>
                <p className="mt-0.5 text-[0.68rem] leading-relaxed text-[var(--muted)]">
                  Adds a Listen button under assistant answers.
                </p>
              </div>
              <Switch.Root
                checked={form.voiceEnabled}
                onCheckedChange={(checked) => set("voiceEnabled", checked)}
                className="relative h-6 w-11 shrink-0 rounded-full bg-[var(--border)] transition-colors data-[state=checked]:bg-[var(--primary)]"
                aria-label="Show read-aloud controls"
              >
                <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[1.375rem]" />
              </Switch.Root>
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <p className="mr-auto hidden text-[0.68rem] text-[var(--muted)] sm:block">
          Preferences apply to new answers immediately after saving.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-soft transition-colors hover:bg-[var(--primary-strong)] disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

export function SettingsSavedHint() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[var(--success)]">
      <Check className="size-3" /> Saved locally
    </span>
  );
}
