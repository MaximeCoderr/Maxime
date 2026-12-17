import "server-only";

import { getProviderBaseUrl } from "./config";

interface LocalServerInfo {
  reachable: boolean;
  /** Installed local model names, cloud-hosted models excluded. */
  models: string[];
}

function localBaseUrl() {
  return getProviderBaseUrl("ollama")
    .replace(/\/v1\/?$/, "")
    .replace(/\/+$/, "");
}

async function readLocalServer(): Promise<LocalServerInfo> {
  const bases = [localBaseUrl(), "http://127.0.0.1:11434", "http://localhost:11434"];
  const tried = new Set<string>();
  for (const base of bases) {
    const b = base.replace(/\/+$/, "");
    if (tried.has(b)) continue;
    tried.add(b);
    try {
      const response = await fetch(`${b}/api/tags`, {
        cache: "no-store",
        signal: AbortSignal.timeout(2000),
      });
      if (!response.ok) continue;
      const payload = (await response.json()) as { models?: Array<{ name?: string }> };
      const models = (payload.models ?? [])
        .map((model) => model.name?.trim() ?? "")
        .filter((name) => name.length > 0 && !name.endsWith(":cloud"));
      return { reachable: true, models };
    } catch {
      // try next base
    }
  }
  return { reachable: false, models: [] };
}

/**
 * Lightweight check used by settings and the health endpoint. It never throws
 * and it never renders a provider key. A missing local server is a normal
 * state, not a failed request.
 */
export async function isLocalModelServerRunning(): Promise<boolean> {
  return (await readLocalServer()).reachable;
}

/** Returns installed local model names, excluding cloud-hosted ones. */
export async function listLocalModels(): Promise<string[]> {
  return (await readLocalServer()).models;
}

/**
 * Picks the model used when a cloud provider rejects a prompt and we fall back
 * to this machine. `LOCAL_FALLBACK_MODEL` wins; otherwise the first installed
 * local model is used.
 */
export async function pickLocalFallbackModel(): Promise<string | null> {
  const preferred = process.env.LOCAL_FALLBACK_MODEL?.trim();
  if (preferred) return preferred;
  const { models } = await readLocalServer();
  return models[0] ?? null;
}
