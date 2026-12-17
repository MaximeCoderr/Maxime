"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronLeft, X } from "lucide-react";
import { toast } from "sonner";
import { Composer } from "@/components/chat/composer";
import { MessageBubble } from "@/components/chat/message-bubble";
import { Welcome } from "@/components/chat/welcome";
import { MODES, MODELS, type ModeId, type ModelId } from "@/lib/constants";
import {
  consumeEventStream,
  NEW_CHAT_EVENT,
  notifyConversationsChanged,
} from "@/lib/stream-client";
import type {
  ChatMessage,
  ConversationDetail,
  FeedbackRating,
  StreamEvent,
  UploadedImage,
} from "@/types/chat";

function tempId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function ChatView({
  initialConversation,
  initialMode,
  userName,
  language,
  demo,
  voiceEnabled = true,
}: {
  initialConversation?: ConversationDetail;
  initialMode: ModeId;
  userName: string | null;
  language: "auto" | "en" | "hi";
  demo: boolean;
  voiceEnabled?: boolean;
}) {
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversation?.id ?? null,
  );
  const [title, setTitle] = useState(initialConversation?.title ?? "New conversation");
  const [mode, setMode] = useState<ModeId>(initialConversation?.mode ?? initialMode);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    (initialConversation?.messages ?? []).map((message) =>
      message.status === "streaming" ? { ...message, status: "error" as const } : message,
    ),
  );
  const [input, setInput] = useState("");
  const [image, setImage] = useState<UploadedImage | null>(null);
  const [model, setModel] = useState<ModelId>("gemma:7b");
  const [deep, setDeep] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const conversationRef = useRef<string | null>(initialConversation?.id ?? null);
  const mountedRef = useRef(true);

  const activeMode = MODES[mode] ?? MODES.general;
  const lastContentLength = messages[messages.length - 1]?.content.length ?? 0;

  useEffect(() => {
    mountedRef.current = true;
    try {
      const savedModel = window.localStorage.getItem("lifepilot:selected-model");
      if (savedModel) setModel(savedModel as ModelId);
    } catch {
      // localStorage may be unavailable; the default model still works.
    }
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const hasHistory = (initialConversation?.messages.length ?? 0) > 0;
    container.scrollTop = hasHistory ? container.scrollHeight : 0;
    // Only on mount — later updates are handled by the stick-to-bottom effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;
    if (!stickToBottomRef.current) return;
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [messages.length, lastContentLength]);

  const resetToNewChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    conversationRef.current = null;
    setConversationId(null);
    setTitle("New conversation");
    setMessages([]);
    setInput("");
    setImage(null);
    setSendError(null);
    setStreaming(false);
    setMode("general");
    window.history.replaceState(null, "", "/chat");
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    window.setTimeout(() => document.getElementById("chat-composer")?.focus(), 50);
  }, []);

  useEffect(() => {
    function onNewChat() {
      resetToNewChat();
    }
    window.addEventListener(NEW_CHAT_EVENT, onNewChat);
    return () => window.removeEventListener(NEW_CHAT_EVENT, onNewChat);
  }, [resetToNewChat]);

  function updateLastMessage(patch: Partial<ChatMessage>) {
    setMessages((current) =>
      current.map((message, index) =>
        index === current.length - 1 ? { ...message, ...patch } : message,
      ),
    );
  }

  async function sendMessage(text: string, imageArg: UploadedImage | null = image) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    if (trimmed.length > 8000) {
      toast.error("That message is too long. Keep it under 8,000 characters.");
      return;
    }

    const selectedMode = mode;
    const selectedDeep = deep;
    const userTempId = tempId("local-user");
    const assistantTempId = tempId("local-assistant");
    const now = new Date().toISOString();
    const sentImage = imageArg;
    const activeConversationId = conversationId;

    const optimisticUser: ChatMessage = {
      id: userTempId,
      role: "user",
      content: trimmed,
      mode: selectedMode,
      status: "complete",
      isDeep: selectedDeep,
      createdAt: now,
      attachments: sentImage
        ? [
            {
              id: sentImage.id,
              mimeType: sentImage.mimeType,
              width: sentImage.width,
              height: sentImage.height,
              url: sentImage.url,
            },
          ]
        : [],
      feedback: null,
    };

    const optimisticAssistant: ChatMessage = {
      id: assistantTempId,
      role: "assistant",
      content: "",
      mode: selectedMode,
      status: "streaming",
      isDeep: selectedDeep,
      createdAt: now,
      attachments: [],
      feedback: null,
    };

    setMessages((current) => [...current, optimisticUser, optimisticAssistant]);
    setInput("");
    setImage(null);
    setSendError(null);
    setStreaming(true);
    stickToBottomRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    let receivedMeta = false;
    let finished = false;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversationId ?? undefined,
          message: trimmed,
          mode: selectedMode,
          deep: selectedDeep,
          model,
          imageId: sentImage?.id,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let detail = "Your message could not be sent. Please try again.";
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) detail = data.error;
        } catch {
          // Keep the generic message.
        }
        throw new Error(detail);
      }

      await consumeEventStream(
        response,
        (event: StreamEvent) => {
          if (event.type === "meta") {
            receivedMeta = true;
            conversationRef.current = event.conversationId;
            setConversationId(event.conversationId);
            setTitle(event.conversationTitle);
            setMessages((current) =>
              current.map((message) => {
                if (message.id === userTempId) return { ...message, id: event.userMessageId };
                if (message.id === assistantTempId) {
                  return {
                    ...message,
                    id: event.assistantMessageId,
                    provider: event.provider,
                    model: event.model,
                  };
                }
                return message;
              }),
            );

            if (!activeConversationId) {
              window.history.replaceState(null, "", `/chat/${event.conversationId}`);
            }
            notifyConversationsChanged();
          } else if (event.type === "delta") {
            setMessages((current) =>
              current.map((message, index) =>
                index === current.length - 1
                  ? { ...message, content: message.content + event.text }
                  : message,
              ),
            );
          } else if (event.type === "done") {
            finished = true;
            setMessages((current) =>
              current.map((message, index) =>
                index === current.length - 1
                  ? { ...message, status: event.status ?? "complete" }
                  : message,
              ),
            );
            setStreaming(false);
            notifyConversationsChanged();
          } else if (event.type === "error") {
            finished = true;
            updateLastMessage({ status: "error" });
            setSendError(event.message);
            setStreaming(false);
            toast.error(event.message);
          }
        },
        controller.signal,
      );

      if (!finished) {
        if (controller.signal.aborted) {
          updateLastMessage({ status: "stopped" });
        } else {
          updateLastMessage({ status: "error" });
          setSendError("The connection ended before the reply was finished. Please try again.");
        }
      }
    } catch (error) {
      const aborted =
        controller.signal.aborted || (error instanceof Error && error.name === "AbortError");

      if (aborted) {
        updateLastMessage({ status: "stopped" });
      } else {
        const message =
          error instanceof Error ? error.message : "Your message could not be sent.";
        setSendError(message);
        toast.error(message);
        if (!receivedMeta) {
          setMessages((current) =>
            current.filter(
              (entry) => entry.id !== userTempId && entry.id !== assistantTempId,
            ),
          );
          setInput(trimmed);
          if (sentImage) setImage(sentImage);
        } else {
          updateLastMessage({ status: "error" });
        }
      }
    } finally {
      if (mountedRef.current) setStreaming(false);
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function stopStreaming() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    updateLastMessage({ status: "stopped" });
  }

  function handleModeChange(next: ModeId) {
    setMode(next);
    if (!conversationRef.current) return;
    void fetch(`/api/conversations/${conversationRef.current}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next }),
    })
      .then((response) => {
        if (response.ok) notifyConversationsChanged();
      })
      .catch(() => undefined);
  }

  function handleModelChange(next: ModelId) {
    setModel(next);
    try {
      window.localStorage.setItem("lifepilot:selected-model", next);
    } catch {
      // Ignore storage errors; selection still applies to this chat.
    }
  }

  async function handleFeedback(messageId: string, rating: FeedbackRating) {
    if (messageId.startsWith("local-")) return;
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId ? { ...message, feedback: rating } : message,
      ),
    );
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, rating }),
      });
      if (!response.ok) throw new Error("Feedback could not be saved.");
      toast.success(rating === 1 ? "Thanks — noted as helpful." : "Thanks — we'll use this to improve.");
    } catch (error) {
      setMessages((current) =>
        current.map((message) =>
          message.id === messageId ? { ...message, feedback: null } : message,
        ),
      );
      toast.error(error instanceof Error ? error.message : "Feedback could not be saved.");
    }
  }

  const hasMessages = messages.length > 0;
  const headerTitle = useMemo(() => title || "New conversation", [title]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-13 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)]/80 px-4 backdrop-blur">
        <Link
          href="/chat"
          className="rounded-lg p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] lg:hidden"
          aria-label="New chat"
        >
          <ChevronLeft className="size-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[0.82rem] font-semibold tracking-tight">{headerTitle}</h1>
          <p className="flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: activeMode.color }}
              aria-hidden="true"
            />
            {activeMode.label}
            {demo ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[var(--warning)]">Demo answers</span>
              </>
            ) : null}
          </p>
        </div>

      </header>

      <div
        ref={scrollRef}
        onScroll={(event) => {
          const target = event.currentTarget;
          stickToBottomRef.current =
            target.scrollHeight - target.scrollTop - target.clientHeight < 96;
        }}
        className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-5 sm:px-6">
          {!hasMessages ? (
            <Welcome
              userName={userName}
              mode={mode}
              onModeChange={handleModeChange}
              onPrompt={(prompt) => void sendMessage(prompt, null)}
              demo={demo}
            />
          ) : (
            <div className="space-y-6">
              {messages.map((message, index) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  streaming={
                    streaming &&
                    index === messages.length - 1 &&
                    message.role === "assistant"
                  }
                  onFeedback={
                    message.role === "assistant" && message.status !== "streaming"
                      ? handleFeedback
                      : undefined
                  }
                  showSpeech={voiceEnabled}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-[var(--border)] bg-[var(--background)]/92 backdrop-blur">
        <div className="safe-bottom mx-auto w-full max-w-3xl px-3 pt-2.5 sm:px-6 sm:pt-3">
          {sendError ? (
            <div className="mb-2 flex items-start gap-2 rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-3 py-2 text-[0.75rem] leading-relaxed text-[var(--danger)]">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <p className="min-w-0 flex-1">{sendError}</p>
              <button
                type="button"
                onClick={() => setSendError(null)}
                className="rounded-full p-0.5 hover:bg-black/5"
                aria-label="Dismiss error"
              >
                <X className="size-3" />
              </button>
            </div>
          ) : null}
          <Composer
            value={input}
            onChange={setInput}
            onSend={() => void sendMessage(input)}
            streaming={streaming}
            onStop={stopStreaming}
            mode={mode}
            onModeChange={handleModeChange}
            deep={deep}
            onDeepChange={setDeep}
            image={image}
            onImageChange={setImage}
            language={language}
            model={model}
            onModelChange={handleModelChange}
          />
        </div>
      </div>
    </div>
  );
}
