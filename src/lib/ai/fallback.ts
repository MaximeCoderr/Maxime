/**
 * Cloud "free" models (for example OpenRouter's Nemotron free tier) can reject
 * a prompt with a moderation message such as:
 *
 *   Upstream request failed: input rejected by content safety screening
 *
 * That is not a bug in LifePilot, but it should not end the conversation. We
 * detect it so the chat route can answer with the local model instead of
 * showing a dead end.
 */
const SAFETY_REJECTION_PATTERNS = [
  /content safety/i,
  /safety screening/i,
  /safety filter/i,
  /moderation/i,
  /input (?:was )?rejected/i,
  /rejected by (?:the )?(?:upstream|provider|safety|moderation)/i,
  /upstream request failed/i,
  /flagged (?:as|for)/i,
  /violat(?:es|ed) .{0,40}(?:policy|policies|guidelines)/i,
];

export function isContentSafetyError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  if (!message) return false;
  return SAFETY_REJECTION_PATTERNS.some((pattern) => pattern.test(message));
}

export function localFallbackNotice() {
  return "> **Answered locally:** the cloud model's safety filter rejected this prompt, so LifePilot used your local model instead.\n\n";
}

/** Short, human explanation used when no local model is available. */
export function friendlySafetyError() {
  return "The cloud model's safety filter rejected this request. Try rephrasing it, or switch to the local model in Settings.";
}
