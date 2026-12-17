import { NextResponse } from "next/server";
import { handleApiError, jsonError, readJson } from "@/lib/api/response";
import { localModelToProviderConfig } from "@/lib/ai/local-model-scanner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { modelId?: string; prompt?: string };
    const modelId = String(body.modelId || "").trim();
    if (!modelId) return jsonError("modelId is required.", 400, "invalid_request");

    const cfg = localModelToProviderConfig(modelId);
    if (!cfg) return jsonError("Unsupported local model id. Rescan local models and try again.", 400, "invalid_model");

    const prompt = (body.prompt || "Reply with exactly: OK").toString().slice(0, 200);
    const started = Date.now();
    const controller = new AbortController();
    // Large local models can take a while to load from disk on a cold start.
    const timeout = setTimeout(() => controller.abort(), 180_000);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const payload = {
        model: cfg.model,
        messages: [{ role: "user", content: prompt }],
        stream: false,
        max_tokens: 24,
        temperature: 0,
      };

      const res = await fetch(`${cfg.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const latencyMs = Date.now() - started;
      const text = await res.text();
      let data: any = null;
      try { data = text ? JSON.parse(text) : null; } catch { /* ignore */ }

      if (!res.ok) {
        const msg =
          data?.error?.message ||
          (res.status === 404 && cfg.runtime === "ollama"
            ? `Model "${cfg.model}" is not installed in Ollama.`
            : `Local model request failed (${res.status}).`);
        return NextResponse.json({ ok: false, modelId, model: cfg.model, runtime: cfg.runtime, latencyMs, error: msg }, { status: 200 });
      }

      const reply =
        data?.choices?.[0]?.message?.content?.toString?.().trim?.() ||
        data?.message?.content?.toString?.().trim?.() ||
        "";
      return NextResponse.json({
        ok: true,
        modelId,
        model: cfg.model,
        runtime: cfg.runtime,
        latencyMs,
        reply: reply.slice(0, 500),
      });
    } catch (err) {
      const latencyMs = Date.now() - started;
      const aborted = err instanceof Error && err.name === "AbortError";
      const msg = aborted
        ? "Local model timed out (cold start can take longer). Try again after it loads."
        : cfg.runtime === "ollama"
          ? "Could not reach Ollama. Start it with `ollama serve`."
          : "Could not reach LM Studio server. Start Local Server in LM Studio.";
      return NextResponse.json({ ok: false, modelId, model: cfg.model, runtime: cfg.runtime, latencyMs, error: msg }, { status: 200 });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    return handleApiError(error);
  }
}
