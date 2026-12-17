import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, Cpu, Download, KeyRound, Zap } from "lucide-react";
import { getCurrentUserWithProfile } from "@/lib/auth/current-user";
import { resolveProviderRuntime } from "@/lib/ai/config";
import { isLocalModelServerRunning, listLocalModels } from "@/lib/ai/local-status";
import { getUsageSummary } from "@/lib/services/usage";
import { DataPrivacy } from "@/components/settings/data-privacy";
import { LocalModelsPanel } from "@/components/settings/local-models-panel";
import { formatCompact, formatUsd } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Settings",
  description: "Shape how LifePilot answers, review usage, and manage your data.",
};

function Progress({ value, max }: { value: number; max: number }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
      <div
        className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export default async function SettingsPage() {
  const data = await getCurrentUserWithProfile();
  if (!data) redirect("/sign-in");

  const [usage] = await Promise.all([getUsageSummary(data.user.id)]);
  const provider = resolveProviderRuntime();
  const localOnline = await isLocalModelServerRunning();
  const localModels = localOnline ? await listLocalModels() : [];
  const localOffline = provider.provider === "ollama" && !localOnline;
  const statusWarning = provider.demo || localOffline;

  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 sm:py-9">
        <header className="mb-6">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
            Your space
          </p>
          <h1 className="mt-1 font-display text-[2rem] leading-tight tracking-tight">Settings</h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
            Manage your AI model, API keys, usage, and data.
          </p>
        </header>

        <div className="space-y-5">
          <LocalModelsPanel />

          <section
            id="ai-provider"
            className="scroll-mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                <Cpu className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">AI Provider</h2>
                  <span
                    className={
                      statusWarning
                        ? "inline-flex items-center gap-1 rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wide text-[var(--warning)]"
                        : "inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wide text-[var(--success)]"
                    }
                  >
                    {statusWarning ? <AlertTriangle className="size-2.5" /> : <CheckCircle2 className="size-2.5" />}
                    {provider.demo ? "Demo mode" : localOffline ? "Offline" : "Live"}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {provider.label} · {provider.model}
                </p>
              </div>
            </div>

            {provider.warning || localOffline ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--warning)]/25 bg-[var(--warning-soft)] px-3 py-2.5 text-[0.75rem] leading-relaxed text-[var(--warning)]">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <p>
                  {localOffline
                    ? "The local Ollama server is offline. Start it with `ollama serve` (or open the Ollama app), then rescan local models."
                    : provider.warning}
                </p>
              </div>
            ) : null}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4">
                <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold">
                  <Download className="size-3.5 text-[var(--primary)]" />
                  Local inference — free, no API key
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Run models on this PC with Ollama or LM Studio. Detected models appear above and in
                  the chat model selector.
                </p>
                <div className="mt-3 space-y-2 text-[0.7rem] text-[var(--muted)]">
                  <p className="font-medium text-[var(--foreground)]">Start Ollama:</p>
                  <pre className="overflow-x-auto rounded-lg bg-[var(--code-bg)] px-3 py-2 font-mono text-[0.68rem] text-[var(--code-fg)]"><code>ollama serve</code></pre>
                  <p className="font-medium text-[var(--foreground)]">Optional: download another model:</p>
                  <pre className="overflow-x-auto rounded-lg bg-[var(--code-bg)] px-3 py-2 font-mono text-[0.68rem] text-[var(--code-fg)]"><code>ollama pull qwen3:8b</code></pre>
                  <p className="font-medium text-[var(--foreground)]">Optional: use LM Studio instead:</p>
                  <p>Open LM Studio and start Local Server on port 1234, then rescan.</p>
                </div>
                <div className="mt-3 border-t border-[var(--border)] pt-3">
                  <p className="text-[0.68rem] font-medium text-[var(--foreground)]">
                    Ollama status: {localOnline ? <span className="text-[var(--success)]">Online</span> : <span className="text-[var(--warning)]">Offline</span>}
                  </p>
                  <p className="mt-1 text-[0.66rem] text-[var(--muted)]">
                    {localModels.length > 0
                      ? `${localModels.length} model${localModels.length === 1 ? "" : "s"} reported by Ollama.`
                      : "No models reported yet. Start Ollama and rescan."}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4">
                <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold">
                  <KeyRound className="size-3.5 text-[var(--accent)]" />
                  Cloud model (OpenRouter) — free tier
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Nemotron 3.5 Lightning free tier. An OpenRouter API key is required.
                </p>
                <div className="mt-3 space-y-2 text-[0.7rem] text-[var(--muted)]">
                  <p className="font-medium text-[var(--foreground)]">1) Create a free key:</p>
                  <p>
                    Get one at{" "}
                    <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="text-[var(--primary)] underline underline-offset-2">openrouter.ai/keys</a>.
                  </p>
                  <p className="font-medium text-[var(--foreground)]">2) Add it to .env.local:</p>
                  <pre className="overflow-x-auto rounded-lg bg-[var(--code-bg)] px-3 py-2 font-mono text-[0.68rem] text-[var(--code-fg)]"><code>{`AI_PROVIDER="nemotron"
OPENROUTER_API_KEY="sk-or-..."`}</code></pre>
                  <p className="font-medium text-[var(--foreground)]">3) Or set it on Fly.io:</p>
                  <pre className="overflow-x-auto rounded-lg bg-[var(--code-bg)] px-3 py-2 font-mono text-[0.68rem] text-[var(--code-fg)]"><code>{`fly secrets set AI_PROVIDER="nemotron" --app ai-assistant-hp
fly secrets set OPENROUTER_API_KEY="sk-or-..." --app ai-assistant-hp`}</code></pre>
                  <p>Note: the free tier may occasionally reject prompts through its content safety filter.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
            <div className="flex items-start gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--warning)]">
                <Zap className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Usage this month</h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Costs are estimates based on public list prices. Demo mode is free.
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[0.72rem] font-medium text-[var(--muted)]">Messages today</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {usage.messagesToday}
                    <span className="ml-1 text-[0.68rem] font-normal text-[var(--muted)]">
                      / {usage.dailyLimit}
                    </span>
                  </p>
                </div>
                <Progress value={usage.messagesToday} max={usage.dailyLimit} />
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[0.72rem] font-medium text-[var(--muted)]">Messages this month</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {formatCompact(usage.messagesThisMonth)}
                  </p>
                </div>
                <p className="mt-2 text-[0.66rem] text-[var(--muted)]">
                  {usage.minuteLimit} per minute limit
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3">
                <p className="text-[0.72rem] font-medium text-[var(--muted)]">Tokens this month</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {formatCompact(usage.inputTokens + usage.outputTokens)}
                </p>
                <p className="mt-0.5 text-[0.66rem] text-[var(--muted)]">
                  {formatCompact(usage.inputTokens)} in · {formatCompact(usage.outputTokens)} out
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3">
                <p className="text-[0.72rem] font-medium text-[var(--muted)]">Estimated cost</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {formatUsd(usage.estimatedCostUsd)}
                </p>
                <p className="mt-0.5 text-[0.66rem] text-[var(--muted)]">
                  {provider.demo || provider.provider === "ollama"
                    ? "Runs locally with no per-message cost."
                    : "Check your provider invoice for exact billing."}
                </p>
              </div>
            </div>
          </section>

          <DataPrivacy />

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pb-6 pt-4 text-[0.68rem] text-[var(--muted)]">
            <p>
              Signed in as{" "}
              <span className="font-medium text-[var(--foreground)]">
                {data.user.email ?? data.user.name ?? "your account"}
              </span>
            </p>
            <div className="flex gap-3">
              <a href="/privacy" className="hover:text-[var(--foreground)] hover:underline">
                Privacy
              </a>
              <a href="/terms" className="hover:text-[var(--foreground)] hover:underline">
                Terms
              </a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
