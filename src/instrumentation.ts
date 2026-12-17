import type { Instrumentation } from "next";

/**
 * Structured server-error logging for production.
 *
 * Every unhandled request error is written to the platform log as one JSON
 * line (Vercel, Docker, and most log drains parse this). Set
 * MONITORING_WEBHOOK_URL to also POST the event to an alerting endpoint.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : undefined;

  const payload = {
    event: "request_error",
    message: error instanceof Error ? error.message : String(error),
    digest,
    path: request.path,
    method: request.method,
    routerKind: context.routerKind,
    routePath: context.routePath,
    routeType: context.routeType,
    timestamp: new Date().toISOString(),
  };

  console.error("[lifepilot] request_error", JSON.stringify(payload));

  const webhook = process.env.MONITORING_WEBHOOK_URL?.trim();
  if (!webhook) return;

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3_000),
    });
  } catch (webhookError) {
    // Monitoring must never take the app down or hide the original error.
    console.error(
      "[lifepilot] monitoring_webhook_failed",
      webhookError instanceof Error ? webhookError.message : String(webhookError),
    );
  }
};
