"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Check,
  Copy,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BrandMark } from "@/components/brand";
import { Markdown } from "@/components/chat/markdown";
import { MODES, type ModeId } from "@/lib/constants";
import { cn, formatClockTime, stripMarkdownForSpeech } from "@/lib/utils";
import type { ChatMessage, FeedbackRating } from "@/types/chat";

function isHindi(text: string) {
  return /[\u0900-\u097F]/.test(text);
}

export function AssistantAvatar({ className }: { className?: string }) {
  return <BrandMark className={cn("size-7 rounded-[0.6rem]", className)} />;
}

export function MessageBubble({
  message,
  streaming,
  onFeedback,
  showSpeech = true,
}: {
  message: ChatMessage;
  streaming?: boolean;
  onFeedback?: (messageId: string, rating: FeedbackRating) => void;
  showSpeech?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const mode = MODES[message.mode as ModeId] ?? MODES.general;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function toggleSpeech() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      stripMarkdownForSpeech(message.content).slice(0, 8000),
    );
    utterance.lang = isHindi(message.content) ? "hi-IN" : "en-IN";
    utterance.rate = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  const isUser = message.role === "user";
  const isError = message.status === "error";

  if (isUser) {
    return (
      <article className="group flex justify-end" aria-label="Your message">
        <div className="max-w-[88%] sm:max-w-[80%]">
          {message.attachments.length > 0 ? (
            <div className="mb-2 flex flex-wrap justify-end gap-2">
              {message.attachments.map((attachment) => (
                <a
                  key={attachment.id}
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)]"
                  title="Open image"
                >
                  <Image
                    src={attachment.url}
                    alt="Attached image"
                    width={attachment.width ?? 320}
                    height={attachment.height ?? 240}
                    className="max-h-56 w-auto max-w-[15rem] object-cover"
                    unoptimized
                  />
                </a>
              ))}
            </div>
          ) : null}
          {message.content ? (
            <div className="whitespace-pre-wrap rounded-2xl rounded-br-md border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[0.9375rem] leading-relaxed text-[var(--foreground)] shadow-soft">
              {message.content}
            </div>
          ) : null}
          <div className="mt-1 flex items-center justify-end gap-2 pr-1 text-[0.65rem] text-[var(--muted)]">
            {message.isDeep ? <span>Deep</span> : null}
            <time dateTime={message.createdAt}>{formatClockTime(message.createdAt)}</time>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group" aria-label="LifePilot response">
      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[0.72rem] text-[var(--muted)]">
        <AssistantAvatar />
        <span className="font-semibold text-[var(--foreground)]">LifePilot</span>
        <span aria-hidden="true">·</span>
        <span>{mode.label}</span>
        {message.isDeep ? (
          <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-[var(--warning)]">
            Deep
          </span>
        ) : null}
        <time className="ml-auto" dateTime={message.createdAt}>
          {formatClockTime(message.createdAt)}
        </time>
      </div>

      <div className="pl-9">
        {streaming && !message.content ? (
          <div className="flex items-center gap-1.5 py-2" aria-label="LifePilot is thinking">
            <span className="size-1.5 animate-bounce rounded-full bg-[var(--primary)] [animation-delay:-0.25s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-[var(--primary)] [animation-delay:-0.12s]" />
            <span className="size-1.5 animate-bounce rounded-full bg-[var(--primary)]" />
          </div>
        ) : message.content ? (
          <Markdown content={message.content} streaming={streaming && message.status === "streaming"} />
        ) : null}

        {isError ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-3 py-2.5 text-[0.8rem] leading-relaxed text-[var(--danger)]">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <p>
              {message.content
                ? "This response was interrupted. Please try again."
                : "I couldn't answer that one. Please try sending your message again."}
            </p>
          </div>
        ) : null}

        {message.status === "stopped" ? (
          <p className="mt-2 text-[0.7rem] font-medium text-[var(--muted)]">Stopped</p>
        ) : null}

        {!streaming && message.content ? (
          <div
            className={cn(
              "mt-2 flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
              isError && "opacity-100",
            )}
          >
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[0.68rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
              aria-label={copied ? "Reply copied" : "Copy reply"}
            >
              {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
              {copied ? "Copied" : "Copy"}
            </button>
            {showSpeech ? (
              <button
                type="button"
                onClick={toggleSpeech}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[0.68rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
                  speaking && "bg-[var(--surface-2)] text-[var(--foreground)]",
                )}
                aria-label={speaking ? "Stop reading reply" : "Read reply aloud"}
              >
                {speaking ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
                {speaking ? "Stop" : "Listen"}
              </button>
            ) : null}
            {onFeedback ? (
              <>
                <span className="mx-1 h-3 w-px bg-[var(--border)]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onFeedback(message.id, 1)}
                  className={cn(
                    "rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--success)]",
                    message.feedback === 1 && "text-[var(--success)]",
                  )}
                  aria-label="Helpful response"
                  aria-pressed={message.feedback === 1}
                >
                  <ThumbsUp className={cn("size-3", message.feedback === 1 && "fill-current")} />
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback(message.id, -1)}
                  className={cn(
                    "rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--danger)]",
                    message.feedback === -1 && "text-[var(--danger)]",
                  )}
                  aria-label="Not helpful response"
                  aria-pressed={message.feedback === -1}
                >
                  <ThumbsDown className={cn("size-3", message.feedback === -1 && "fill-current")} />
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
