import "server-only";

import { getProviderBaseUrl } from "./config";

export type LocalRuntime = "ollama" | "lmstudio";
export type LocalModelStatus = "ready" | "server_offline" | "disk_only";

export interface LocalModelInfo {
  id: string; // local:<runtime>:<name>
  name: string;
  label: string;
  runtime: LocalRuntime | "disk";
  status: LocalModelStatus;
  sizeBytes?: number;
  modifiedAt?: string;
  details?: string;
  serveHint?: string;
}

export interface LocalScanResult {
  models: LocalModelInfo[];
  runtimes: {
    ollama: { online: boolean; baseUrl: string; error?: string };
    lmstudio: { online: boolean; baseUrl: string; error?: string };
  };
  scannedDirs: Array<{ path: string; exists: boolean; note?: string }>;
}

function cleanBase(url: string) {
  return url.replace(/\/+$/, "");
}

function ollamaBase() {
  return cleanBase(getProviderBaseUrl("ollama").replace(/\/v1\/?$/, ""));
}

function lmStudioBase() {
  return cleanBase(
    (process.env.LMSTUDIO_BASE_URL?.trim() || "http://127.0.0.1:1234/v1").replace(/\/v1\/?$/, ""),
  );
}

function fmtBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return undefined;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 || i === 0 ? v.toFixed(0) : v.toFixed(1)} ${units[i]}`;
}

async function scanOllama(): Promise<{ online: boolean; baseUrl: string; models: LocalModelInfo[]; error?: string }> {
  const baseUrl = ollamaBase();
  const bases = [baseUrl, "http://127.0.0.1:11434", "http://localhost:11434"];
  const tried = new Set<string>();
  for (const bRaw of bases) {
    const b = cleanBase(bRaw);
    if (tried.has(b)) continue;
    tried.add(b);
    try {
      const res = await fetch(`${b}/api/tags`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
      if (!res.ok) continue;
      const payload = (await res.json()) as {
        models?: Array<{
          name?: string;
          model?: string;
          size?: number;
          modified_at?: string;
          details?: { parameter_size?: string; quantization_level?: string; family?: string; format?: string };
        }>;
      };
      const models = (payload.models ?? [])
        .map((m): LocalModelInfo | null => {
          const name = (m.name || m.model || "").trim();
          if (!name || name.endsWith(":cloud")) return null;
          const details = [m.details?.family, m.details?.parameter_size, m.details?.quantization_level]
            .filter(Boolean)
            .join(" · ");
          return {
            id: `local:ollama:${name}`,
            name,
            label: name,
            runtime: "ollama" as const,
            status: "ready" as const,
            sizeBytes: typeof m.size === "number" ? m.size : undefined,
            modifiedAt: m.modified_at,
            details: details || undefined,
          } satisfies LocalModelInfo;
        })
        .filter((m): m is LocalModelInfo => !!m);
      return { online: true, baseUrl: b, models };
    } catch {
      // try next
    }
  }
  return {
    online: false,
    baseUrl,
    models: [],
    error: "Ollama is not running. Start it with `ollama serve` (or open the Ollama app).",
  };
}

async function scanLmStudio(): Promise<{ online: boolean; baseUrl: string; models: LocalModelInfo[]; error?: string }> {
  const baseUrl = lmStudioBase();
  try {
    const res = await fetch(`${baseUrl}/v1/models`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as { data?: Array<{ id?: string; owned_by?: string }> };
    const models = (payload.data ?? [])
      .map((m): LocalModelInfo | null => {
        const name = (m.id || "").trim();
        if (!name) return null;
        return {
          id: `local:lmstudio:${name}`,
          name,
          label: name,
          runtime: "lmstudio" as const,
          status: "ready" as const,
          details: m.owned_by ? `LM Studio · ${m.owned_by}` : "LM Studio",
        } satisfies LocalModelInfo;
      })
      .filter((m): m is LocalModelInfo => !!m);
    return { online: true, baseUrl, models };
  } catch {
    return {
      online: false,
      baseUrl,
      models: [],
      error: "LM Studio server is not running. Open LM Studio and start the Local Server (port 1234).",
    };
  }
}

function safeReadDir(dir: string): Array<{ name: string; isDir: boolean; size?: number }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path") as typeof import("node:path");
    return fs.readdirSync(dir, { withFileTypes: true }).map((e) => {
      let size: number | undefined;
      if (!e.isDirectory()) {
        try {
          size = fs.statSync(path.join(dir, e.name)).size;
        } catch {
          /* ignore */
        }
      }
      return { name: e.name, isDir: e.isDirectory(), size };
    });
  } catch {
    return [];
  }
}

function modelDirs(): string[] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require("node:path") as typeof import("node:path");
  const home = process.env.USERPROFILE || process.env.HOME || "";
  return [
    process.env.LOCAL_MODELS_DIR?.trim(),
    home ? path.join(home, ".cache", "huggingface", "hub") : null,
    home ? path.join(home, ".ollama", "models") : null,
    home ? path.join(home, ".lmstudio", "models") : null,
    "D:\\ollama-models",
  ].filter((v): v is string => !!v && v.length > 0);
}

/** Reads Ollama manifests so downloaded models are visible even when Ollama is stopped. */
function scanOllamaManifests(dirs: string[], knownNames: Set<string>): LocalModelInfo[] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require("node:path") as typeof import("node:path");
  const found: LocalModelInfo[] = [];
  const seen = new Set<string>();

  for (const root of dirs) {
    for (const folderName of ["manifests", "manifests-v2"]) {
      const manifestRoot = path.join(/*turbopackIgnore: true*/ root, folderName);
      if (!fs.existsSync(/*turbopackIgnore: true*/ manifestRoot)) continue;

      const walk = (dir: string, depth: number) => {
        if (depth > 6 || found.length >= 200) return;
        for (const entry of safeReadDir(dir)) {
          if (found.length >= 200) break;
          const full = path.join(dir, entry.name);
          if (entry.isDir) {
            walk(full, depth + 1);
            continue;
          }
          const rel = path.relative(manifestRoot, full);
          const parts = rel.split(path.sep).filter(Boolean);
          if (parts.length < 3 || parts.length > 5) continue;
          const tag = parts[parts.length - 1];
          const namespace = parts.slice(0, -1);
          if (namespace[0] === "registry.ollama.ai" || namespace[0] === "ollama.com") namespace.shift();
          if (namespace[0] === "library") namespace.shift();
          const name = `${namespace.join("/")}:${tag}`;
          const key = name.toLowerCase();
          if (seen.has(key) || knownNames.has(key)) continue;
          seen.add(key);

          let sizeBytes: number | undefined;
          try {
            const manifest = JSON.parse(fs.readFileSync(full, "utf8")) as {
              layers?: Array<{ size?: number }>;
            };
            const total = (manifest.layers ?? []).reduce((sum, layer) => sum + (layer.size ?? 0), 0);
            if (total > 0) sizeBytes = total;
          } catch {
            // Metadata is optional; the model name is still useful.
          }

          found.push({
            id: `disk:ollama:${name}`,
            name,
            label: name,
            runtime: "disk",
            status: "disk_only",
            sizeBytes,
            details: `Ollama download · ${fmtBytes(sizeBytes) || "size unknown"}`,
            serveHint: "Already downloaded in Ollama storage — start Ollama to chat with it.",
          });
        }
      };

      walk(manifestRoot, 0);
    }
  }

  return found;
}

function scanDiskDirs(
  knownNames: Set<string>,
  dirs: string[] = modelDirs(),
): { scannedDirs: LocalScanResult["scannedDirs"]; models: LocalModelInfo[] } {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require("node:path") as typeof import("node:path");

  const scannedDirs: LocalScanResult["scannedDirs"] = [];
  const models: LocalModelInfo[] = [];
  const seen = new Set<string>();

  for (const dir of dirs) {
    const exists = (() => {
      try {
        return fs.existsSync(dir);
      } catch {
        return false;
      }
    })();
    scannedDirs.push({ path: dir, exists, note: exists ? undefined : "not found" });
    if (!exists) continue;
    const entries = safeReadDir(dir);
    const candidates: Array<{ name: string; size?: number; where: string }> = [];
    for (const e of entries) {
      if (!e.isDir && e.name.toLowerCase().endsWith(".gguf")) {
        candidates.push({ name: e.name, size: e.size, where: dir });
      }
      if (e.isDir) {
        const sub = path.join(dir, e.name);
        for (const s of safeReadDir(sub)) {
          if (!s.isDir && s.name.toLowerCase().endsWith(".gguf")) {
            candidates.push({ name: s.name, size: s.size, where: sub });
          }
        }
      }
    }
    for (const c of candidates) {
      const key = c.name.toLowerCase();
      if (seen.has(key)) continue;
      const baseName = c.name.replace(/\.gguf$/i, "");
      if (knownNames.has(baseName.toLowerCase())) continue;
      seen.add(key);
      models.push({
        id: `disk:${c.name}`,
        name: c.name,
        label: baseName,
        runtime: "disk",
        status: "disk_only",
        sizeBytes: c.size,
        details: `GGUF on disk · ${fmtBytes(c.size) || "size unknown"}`,
        serveHint: "Downloaded on disk — load it in Ollama (`ollama create`) or LM Studio to chat.",
      });
    }

    if (dir.toLowerCase().includes("huggingface")) {
      for (const e of entries) {
        if (e.isDir && e.name.startsWith("models--")) {
          const repo = e.name.replace(/^models--/, "").replace(/--/g, "/");
          const key = repo.toLowerCase();
          if (seen.has(key) || knownNames.has(key)) continue;
          seen.add(key);
          models.push({
            id: `disk:hf:${repo}`,
            name: repo,
            label: repo,
            runtime: "disk",
            status: "disk_only",
            details: "Hugging Face cache (downloaded)",
            serveHint: "Downloaded on disk — serve via LM Studio / llama.cpp / Ollama (GGUF) to chat.",
          });
        }
      }
    }
  }

  return { scannedDirs, models };
}

export async function scanLocalModels(): Promise<LocalScanResult> {
  const [ollama, lmstudio] = await Promise.all([scanOllama(), scanLmStudio()]);
  const known = new Set<string>();
  for (const m of [...ollama.models, ...lmstudio.models]) {
    known.add(m.name.toLowerCase());
    known.add(m.name.toLowerCase().replace(/:latest$/, ""));
  }

  const dirs = modelDirs();
  const manifestModels = scanOllamaManifests(dirs, known);
  for (const m of manifestModels) {
    known.add(m.name.toLowerCase());
    known.add(m.name.toLowerCase().replace(/:latest$/, ""));
  }
  const disk = scanDiskDirs(known, dirs);
  const models = [...ollama.models, ...lmstudio.models, ...manifestModels, ...disk.models];

  return {
    models,
    runtimes: {
      ollama: { online: ollama.online, baseUrl: ollama.baseUrl, error: ollama.error },
      lmstudio: { online: lmstudio.online, baseUrl: lmstudio.baseUrl, error: lmstudio.error },
    },
    scannedDirs: disk.scannedDirs,
  };
}

export function parseLocalModelId(id: string): { runtime: LocalRuntime; model: string } | null {
  if (!id.startsWith("local:")) return null;
  const rest = id.slice("local:".length);
  const idx = rest.indexOf(":");
  if (idx <= 0) return null;
  const runtime = rest.slice(0, idx);
  const model = rest.slice(idx + 1);
  if ((runtime === "ollama" || runtime === "lmstudio") && model) return { runtime, model };
  return null;
}

export function localModelToProviderConfig(
  id: string,
): { provider: "ollama" | "openai"; baseUrl: string; model: string; label: string; runtime: LocalRuntime } | null {
  const parsed = parseLocalModelId(id);
  if (!parsed) return null;
  if (parsed.runtime === "ollama") {
    return {
      provider: "ollama",
      baseUrl: getProviderBaseUrl("ollama"),
      model: parsed.model,
      label: `Ollama (${parsed.model})`,
      runtime: "ollama",
    };
  }
  const lmBase = cleanBase(process.env.LMSTUDIO_BASE_URL?.trim() || "http://127.0.0.1:1234/v1");
  const baseUrl = lmBase.endsWith("/v1") ? lmBase : `${lmBase}/v1`;
  return { provider: "openai", baseUrl, model: parsed.model, label: `LM Studio (${parsed.model})`, runtime: "lmstudio" };
}

export function formatModelSize(bytes?: number) {
  return fmtBytes(bytes);
}
