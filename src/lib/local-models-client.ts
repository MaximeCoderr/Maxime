export type LocalModelRuntime = "ollama" | "lmstudio" | "disk";
export type LocalModelAvailability = "ready" | "server_offline" | "disk_only";

export interface LocalModelOption {
  id: string;
  name: string;
  label: string;
  runtime: LocalModelRuntime;
  status: LocalModelAvailability;
  sizeBytes?: number;
  modifiedAt?: string;
  details?: string;
  serveHint?: string;
  sizeLabel?: string;
}

export interface LocalScanResponse {
  ok: boolean;
  models: LocalModelOption[];
  runtimes: {
    ollama: { online: boolean; baseUrl: string; error?: string };
    lmstudio: { online: boolean; baseUrl: string; error?: string };
  };
  scannedDirs: Array<{ path: string; exists: boolean; note?: string }>;
  scannedAt: string;
}

export interface LocalTestResponse {
  ok: boolean;
  modelId: string;
  model: string;
  runtime: "ollama" | "lmstudio";
  latencyMs?: number;
  reply?: string;
  error?: string;
}

export async function fetchLocalModels(): Promise<LocalScanResponse> {
  const response = await fetch("/api/models/local", { cache: "no-store" });
  const data = (await response.json()) as LocalScanResponse & { error?: string };
  if (!response.ok || !data.ok) {
    throw new Error(data.error || "Local models could not be scanned.");
  }
  return data;
}

export async function testLocalModel(modelId: string): Promise<LocalTestResponse> {
  const response = await fetch("/api/models/local/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modelId }),
  });
  const data = (await response.json()) as LocalTestResponse & { error?: string };
  if (!response.ok) throw new Error(data.error || "The local model test failed.");
  return data;
}
