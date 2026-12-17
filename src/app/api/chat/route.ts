import { eq } from "drizzle-orm";
import { requireUser, getOrCreateProfile } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { messages } from "@/lib/db/schema";
import { chatRequestSchema } from "@/lib/validation";
import { handleApiError, jsonError, readJson } from "@/lib/api/response";
import { checkChatRateLimit } from "@/lib/services/rate-limit";
import {
  attachUnusedImageToMessage,
  bytesToBase64,
  getOwnedAttachment,
} from "@/lib/services/attachments";
import {
  createConversation,
  getConversationRow,
  listMessageHistory,
  touchConversation,
} from "@/lib/services/conversations";
import { recordUsage } from "@/lib/services/usage";
import { getAIProvider } from "@/lib/ai";
import { getMaxOutputTokens, getContextCharLimit } from "@/lib/ai/config";
import {
  friendlySafetyError,
  isContentSafetyError,
  localFallbackNotice,
} from "@/lib/ai/fallback";
import {
  isLocalModelServerRunning,
  listLocalModels,
  pickLocalFallbackModel,
} from "@/lib/ai/local-status";
import { localModelToProviderConfig } from "@/lib/ai/local-model-scanner";
import { createOpenAICompatibleProvider } from "@/lib/ai/providers/openai-compatible";
import type { AIProvider } from "@/lib/ai/types";
import { buildContextMessages } from "@/lib/ai/context";
import { buildContextNote, buildSystemPrompt } from "@/lib/ai/prompts";
import { detectMode, suggestDeepAnswer } from "@/lib/ai/router";
import { assessSafety, crisisSupportBlock, SAFE_FALLBACK_REFUSAL } from "@/lib/ai/safety";
import { estimateTokens } from "@/lib/utils";
import type { ModeId } from "@/lib/constants";
import type { StreamEvent } from "@/types/chat";

export const runtime = "nodejs";
export const maxDuration = 300;

function sse(event: StreamEvent) {
  return `data: ${JSON.stringify(event)}\n\n`;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function* staticStream(text: string): AsyncGenerator<{ type: "text"; text: string }> {
  const words = text.match(/\S+\s*/g) ?? [text];
  for (let index = 0; index < words.length; index += 4) {
    yield { type: "text", text: words.slice(index, index + 4).join("") };
    await wait(8);
  }
}

function friendlyProviderError(error: unknown) {
  if (isContentSafetyError(error)) return friendlySafetyError();
  if (error instanceof Error) {
    const message = error.message.replace(/\s+/g, " ").trim();
    if (message) {
      if (/model .*not found/i.test(message)) {
        return `${message.slice(0, 220)}. Install it with \`ollama pull ${message.match(/model '([^']+)'/i)?.[1] || "gemma:7b"}\` (or pick an installed model in chat).`;
      }
      return message.slice(0, 400);
    }
  }
  return "The response was interrupted. Please try again.";
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const payload = await readJson(request);
    const parsed = chatRequestSchema.safeParse(payload);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your message.", 400, "invalid_request");
    }

    const { message, imageId } = parsed.data;
    const selectedModel: string = parsed.data.model ?? "gemma:7b";
    const selectedMode = parsed.data.mode;
    const deep = parsed.data.deep ?? suggestDeepAnswer(message);

    const rate = await checkChatRateLimit(user.id);
    if (!rate.allowed) {
      const text =
        rate.scope === "day"
          ? `You've reached today's limit of ${rate.limit} messages. It resets at midnight.`
          : `You're sending messages a little too quickly. Try again in ${rate.retryAfterSeconds} seconds.`;
      return Response.json(
        { error: text, code: "rate_limited" },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(rate.retryAfterSeconds),
            "X-RateLimit-Limit": String(rate.limit),
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }

    let image: Awaited<ReturnType<typeof getOwnedAttachment>> = null;
    if (imageId) {
      image = await getOwnedAttachment(user.id, imageId);
      if (!image) {
        return jsonError("That image was not found. Please upload it again.", 404, "image_not_found");
      }
      if (image.messageId) {
        return jsonError("That image is already attached to a message.", 409, "image_used");
      }
    }

    const db = await getDb();
    const profile = await getOrCreateProfile(user.id);
    const safety = assessSafety(message);
    const { provider: defaultProvider, runtime } = getAIProvider();

    // Local model selected from "My Computer" (Ollama / LM Studio)
    const localCfg = localModelToProviderConfig(selectedModel);
    let provider = defaultProvider;
    let providerLabel = runtime.label;
    let providerModel = deep ? runtime.deepModel : selectedModel;
    let supportsVision = runtime.supportsVision;

    if (localCfg) {
      provider = createOpenAICompatibleProvider(localCfg.provider, {
        baseUrl: localCfg.baseUrl,
        apiKey: "",
        label: localCfg.label,
        supportsVision: false,
      });
      providerLabel = localCfg.label;
      providerModel = localCfg.model;
      supportsVision = false;
    } else {
      const localModels = runtime.provider === "ollama" ? await listLocalModels() : [];
      const resolvedSelectedModel: string =
        runtime.provider === "ollama" && localModels.length > 0
          ? (localModels.includes(selectedModel) ? selectedModel : localModels[0])
          : selectedModel;
      providerModel = deep ? runtime.deepModel : resolvedSelectedModel;
    }

    // Local inference (including LM Studio) needs the shorter CPU-friendly context.
    const effectiveProviderId = localCfg
      ? localCfg.runtime === "ollama"
        ? "ollama"
        : "openai"
      : runtime.provider;
    const compactPrompt = !!localCfg || runtime.provider === "ollama";

    let conversation = parsed.data.conversationId
      ? await getConversationRow(user.id, parsed.data.conversationId)
      : null;
    if (parsed.data.conversationId && !conversation) {
      return jsonError("Conversation not found.", 404, "conversation_not_found");
    }

    const isNewConversation = !conversation;
    if (!conversation) {
      conversation = await createConversation(user.id, {
        mode: selectedMode,
        firstMessage: message,
      });
    }

    const conversationId = conversation.id;
    const title = conversation.title;

    const [userMessage] = await db
      .insert(messages)
      .values({
        conversationId,
        userId: user.id,
        role: "user",
        content: message,
        mode: selectedMode,
        isDeep: deep,
        status: "complete",
        inputTokens: 0,
      })
      .returning();

    if (image && imageId) {
      const attached = await attachUnusedImageToMessage({
        userId: user.id,
        attachmentId: imageId,
        messageId: userMessage.id,
      });
      if (!attached) {
        image = null;
      }
    }

    const [assistantMessage] = await db
      .insert(messages)
      .values({
        conversationId,
        userId: user.id,
        role: "assistant",
        content: "",
        mode: selectedMode,
        provider: provider.id,
        model: providerModel,
        isDeep: deep,
        status: "streaming",
      })
      .returning();

    const history = await listMessageHistory(user.id, conversationId);
    const historyForContext = history.map((row) => ({
      id: row.id,
      role: row.role as "user" | "assistant" | "system",
      content: row.content,
      status: row.status,
      images:
        row.id === userMessage.id && image && supportsVision
          ? [
              {
                mimeType: image.mimeType,
                data: bytesToBase64(image.data),
              },
            ]
          : undefined,
    }));

    const context = buildContextMessages(historyForContext, {
      currentMessageId: userMessage.id,
      maxChars: getContextCharLimit(effectiveProviderId),
    });

    let routedMode: ModeId = selectedMode;
    if (selectedMode === "general") {
      const detection = detectMode(message);
      if (detection.confidence === "high" && detection.mode !== "general") {
        routedMode = detection.mode;
      }
    }

    const promptNotes = [safety.promptNote, buildContextNote(context.droppedCount)]
      .filter(Boolean)
      .join("\n\n");

    const system =
      buildSystemPrompt({
        mode: routedMode,
        profile,
        deep,
        compact: compactPrompt,
      }) + (promptNotes ? `\n\n## Notes\n${promptNotes}` : "");

    const model = providerModel;
    const maxTokens = getMaxOutputTokens(deep, effectiveProviderId);

    const abortController = new AbortController();
    const onAbort = () => abortController.abort();
    request.signal.addEventListener("abort", onAbort);

    const encoder = new TextEncoder();
    const startedAt = Date.now();
    let inputTokens = estimateTokens(system + context.messages.map((m) => m.content).join("\n"));
    let outputTokens = 0;
    let finalStatus: "complete" | "stopped" | "error" = "complete";
    let finalContent = "";
    let closed = false;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: StreamEvent) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(sse(event)));
          } catch {
            closed = true;
          }
        };

        const appendText = (text: string) => {
          if (!text) return;
          finalContent += text;
          send({ type: "delta", text });
        };

        const runProvider = async (
          streamProvider: AIProvider,
          streamSystem: string,
          streamModel: string,
          streamTokens: number,
        ) => {
          for await (const event of streamProvider.stream({
            system: streamSystem,
            messages: context.messages,
            model: streamModel,
            maxTokens: streamTokens,
            mode: routedMode,
            deep,
            signal: abortController.signal,
          })) {
            if (abortController.signal.aborted) {
              finalStatus = "stopped";
              break;
            }
            if (event.type === "text") {
              appendText(event.text);
            } else if (event.type === "usage") {
              if (event.inputTokens) inputTokens = event.inputTokens;
              if (event.outputTokens) outputTokens = event.outputTokens;
            }
          }
        };

        send({
          type: "meta",
          conversationId,
          conversationTitle: title,
          userMessageId: userMessage.id,
          assistantMessageId: assistantMessage.id,
          provider: provider.id === "mock" ? "mock" : provider.id,
          model,
          demo: runtime.demo && !localCfg,
          mode: selectedMode,
          routedMode: routedMode !== selectedMode ? routedMode : undefined,
          warning: localCfg ? undefined : runtime.warning,
        });

        try {
          if (safety.crisis) {
            for await (const chunk of staticStream(crisisSupportBlock())) {
              appendText(chunk.text);
            }
          }

          if (safety.blocked) {
            for await (const chunk of staticStream(safety.refusal || SAFE_FALLBACK_REFUSAL)) {
              appendText(chunk.text);
            }
          } else {
            if (image && !supportsVision) {
              for await (const chunk of staticStream(
                `> **Image not analyzed:** ${providerLabel} is text-only. I can still help based on your text below.\n\n`,
              )) {
                appendText(chunk.text);
              }
            }

            try {
              await runProvider(provider, system, model, maxTokens);
            } catch (streamError) {
              const streamAborted =
                abortController.signal.aborted ||
                (streamError instanceof Error && streamError.name === "AbortError");
              if (streamAborted) throw streamError;

              const canFallBack =
                runtime.provider !== "ollama" &&
                finalContent.trim().length === 0 &&
                isContentSafetyError(streamError);

              if (!canFallBack) throw streamError;

              const localModel = (await isLocalModelServerRunning())
                ? await pickLocalFallbackModel()
                : null;

              if (!localModel) {
                for await (const chunk of staticStream(friendlySafetyError())) {
                  appendText(chunk.text);
                }
              } else {
                appendText(localFallbackNotice());
                const localSystem = buildSystemPrompt({
                  mode: routedMode,
                  profile,
                  deep,
                  compact: true,
                });
                await runProvider(
                  createOpenAICompatibleProvider("ollama"),
                  localSystem,
                  localModel,
                  getMaxOutputTokens(deep, "ollama"),
                );
              }
            }
          }

          if (finalStatus !== "stopped") {
            if (!finalContent.trim()) {
              finalStatus = "error";
              appendText("I couldn't produce a response. Please try again.");
            }
            outputTokens = outputTokens || estimateTokens(finalContent);
            await db
              .update(messages)
              .set({
                content: finalContent,
                status: finalStatus,
                inputTokens,
                outputTokens,
                latencyMs: Date.now() - startedAt,
              })
              .where(eq(messages.id, assistantMessage.id));

            send({
              type: "done",
              usage: { inputTokens, outputTokens },
              status: finalStatus,
            });
          } else {
            await db
              .update(messages)
              .set({
                content: finalContent,
                status: "stopped",
                inputTokens,
                outputTokens: outputTokens || estimateTokens(finalContent),
                latencyMs: Date.now() - startedAt,
              })
              .where(eq(messages.id, assistantMessage.id));
          }
        } catch (error) {
          const aborted =
            abortController.signal.aborted ||
            (error instanceof Error && error.name === "AbortError");
          finalStatus = aborted ? "stopped" : "error";

          await db
            .update(messages)
            .set({
              content: finalContent,
              status: finalStatus,
              inputTokens,
              outputTokens: outputTokens || estimateTokens(finalContent),
              latencyMs: Date.now() - startedAt,
            })
            .where(eq(messages.id, assistantMessage.id))
            .catch(() => undefined);

          if (!aborted) {
            send({ type: "error", message: friendlyProviderError(error) });
          }
        } finally {
          request.signal.removeEventListener("abort", onAbort);
          await touchConversation(conversationId, {
            mode: selectedMode,
            ...(isNewConversation ? { title } : {}),
          }).catch(() => undefined);

          await recordUsage({
            userId: user.id,
            kind: "chat",
            mode: selectedMode,
            provider: provider.id,
            model,
            inputTokens,
            outputTokens: outputTokens || estimateTokens(finalContent),
          }).catch((error) => console.error("Could not record usage", error));

          closed = true;
          try {
            controller.close();
          } catch {
            // Client already disconnected.
          }
        }
      },
      cancel() {
        closed = true;
        abortController.abort();
        request.signal.removeEventListener("abort", onAbort);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
