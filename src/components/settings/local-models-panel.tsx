"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HardDrive,
  RefreshCw,
  Server,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  fetchLocalModels,
  testLocalModel,
  type LocalScanResponse,
} from "@/lib/local-models-client";

interface TestResult {
  ok: boolean;
  message: string;
}

export function LocalModelsPanel() {
  const [scan, setScan] = useState<LocalScanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [tests, setTests] = useState<Record<string, TestResult>>({});

  async function load(announce = false) {
    if (loading) return;
    setLoading(true);
    try {
      const result = await fetchLocalModels();
      setScan(result);
      setError(null);
      if (announce) {
        const ready = result.models.filter((model) => model.status === "ready").length;
        toast.success("Local models rescanned", {
          description: `${ready} ready to use, ${result.models.length - ready} found on disk.`,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Local models could not be scanned.";
      setError(message);
      if (announce) toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(false);
    // Initial client-side scan; manual rescan is available below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runTest(modelId: string, label: string) {
    setTestingId(modelId);
    try {
      const result = await testLocalModel(modelId);
      const message = result.ok
        ? `Replied in ${result.latencyMs ?? 0} ms${result.reply ? `: “${result.reply}”` : ""}`
        : result.error || "The model did not reply.";
      setTests((current) => ({
        ...current,
        [modelId]: { ok: result.ok, message },
      }));
      if (result.ok) toast.success(`${label} is working`, { description: message });
      else toast.error(`${label} did not reply`, { description: message });
    } catch (err) {
      const message = err instanceof Error ? err.message : "The test could not run.";
      setTests((current) => ({ ...current, [modelId]: { ok: false, message } }));
      toast.error(message);
    } finally {
      setTestingId(null);
    }
  }

  const readyCount = scan?.models.filter((m) => m.status === "ready").length ?? 0;
  const diskCount = scan?.models.length ? scan.models.length - readyCount : 0;

  return (
    <section
      id="local-models"
      className="scroll-mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
            <HardDrive className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Local models on this computer</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[var(--muted)]">
              Detected from Ollama, LM Studio, Hugging Face cache, GGUF folders, and Ollama storage.
              Nothing is downloaded again.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-2)]/70 disabled:opacity-50"
        >
          <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          Rescan Local Models
        </button>
      </div>

      {scan ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.68rem]">
          <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 font-semibold text-[var(--success)]">
            {readyCount} ready
          </span>
          <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 font-semibold text-[var(--muted)]">
            {diskCount} on disk
          </span>
          <span className="text-[var(--muted)]">
            Last scan: {new Date(scan.scannedAt).toLocaleTimeString()}
          </span>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-3 py-2.5 text-xs leading-relaxed text-[var(--danger)]">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </div>
      ) : null}

      {scan ? (
        <>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {(["ollama", "lmstudio"] as const).map((runtime) => {
              const info = scan.runtimes[runtime];
              const label = runtime === "ollama" ? "Ollama" : "LM Studio";
              return (
                <div
                  key={runtime}
                  className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2.5"
                >
                  <Server className="mt-0.5 size-3.5 shrink-0 text-[var(--muted)]" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">
                      {label}:{" "}
                      <span className={info.online ? "text-[var(--success)]" : "text-[var(--warning)]"}>
                        {info.online ? "Online" : "Offline"}
                      </span>
                    </p>
                    <p className="mt-0.5 break-all text-[0.65rem] text-[var(--muted)]">
                      {info.error || info.baseUrl}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {scan.models.length > 0 ? (
            <div className="mt-4 space-y-2">
              {scan.models.map((model) => {
                const ready = model.status === "ready";
                const test = tests[model.id];
                return (
                  <div
                    key={model.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {ready ? (
                          <CheckCircle2 className="size-3.5 shrink-0 text-[var(--success)]" />
                        ) : (
                          <HardDrive className="size-3.5 shrink-0 text-[var(--muted)]" />
                        )}
                        <p className="truncate text-xs font-semibold">{model.label}</p>
                        <span className="rounded-full bg-[var(--surface)] px-1.5 py-0.5 text-[0.6rem] font-medium uppercase text-[var(--muted)]">
                          {model.runtime}
                        </span>
                      </div>
                      {ready ? (
                        <button
                          type="button"
                          onClick={() => void runTest(model.id, model.label)}
                          disabled={testingId === model.id}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[0.65rem] font-medium text-[var(--primary)] transition-colors hover:bg-[var(--primary)]/10 disabled:opacity-50"
                        >
                          <Zap className={cn("size-3", testingId === model.id && "animate-pulse")} />
                          {testingId === model.id ? "Testing…" : "Test reply"}
                        </button>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[0.65rem] text-[var(--muted)]">
                      <span className="font-mono">{model.name}</span>
                      {model.sizeLabel ? <span>· {model.sizeLabel}</span> : null}
                      {model.details ? <span>· {model.details}</span> : null}
                    </div>
                    {!ready && model.serveHint ? (
                      <p className="mt-1 text-[0.65rem] leading-snug text-[var(--warning)]">
                        {model.serveHint}
                      </p>
                    ) : null}
                    {test ? (
                      <p
                        className={cn(
                          "mt-1.5 text-[0.65rem] leading-snug",
                          test.ok ? "text-[var(--success)]" : "text-[var(--danger)]",
                        )}
                      >
                        {test.message}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-xs text-[var(--muted)]">
              No downloaded models were found on this computer.
            </p>
          )}

          <details className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3 text-[0.68rem] text-[var(--muted)]">
            <summary className="cursor-pointer font-medium text-[var(--foreground)]">
              Scanned folders
            </summary>
            <ul className="mt-2 space-y-1">
              {scan.scannedDirs.map((dir) => (
                <li key={dir.path} className="flex flex-wrap items-center gap-1.5 break-all">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      dir.exists ? "bg-[var(--success)]" : "bg-[var(--muted)]",
                    )}
                  />
                  <span className="font-mono">{dir.path}</span>
                  <span>· {dir.exists ? "found" : "not found"}</span>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="mt-4 text-xs text-[var(--muted)]">Scanning this computer…</p>
      )}
    </section>
  );
}
