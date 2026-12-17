"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  AlertTriangle,
  ArrowUp,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  HardDrive,
  ImagePlus,
  Loader2,
  Mic,
  RefreshCw,
  Square,
  X,
  List,
} from "lucide-react";
import { toast } from "sonner";
import { ModeIcon } from "@/components/mode-icon";
import { MODES, MODEL_LIST, UI_MODE_LIST, modelLabel, type ModeId, type ModelId } from "@/lib/constants";
import { compressImage } from "@/lib/image-compress";
import { fetchLocalModels, type LocalModelOption } from "@/lib/local-models-client";
import { cn } from "@/lib/utils";
import type { UploadedImage } from "@/types/chat";
import type { SpeechRecognitionInstance } from "@/types/speech";

const MAX_CHARS = 8000;

const VOICE_ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow it in your browser settings and try again.",
  "service-not-allowed": "Voice input is not available in this browser.",
  "no-speech": "I didn't hear anything. Try again and speak a little closer to the microphone.",
  network: "Voice input needs a connection. Check your network and try again.",
  "audio-capture": "No microphone was found. Connect one and try again.",
};

export function Composer({
  value,
  onChange,
  onSend,
  streaming,
  onStop,
  mode,
  onModeChange,
  deep,
  onDeepChange,
  image,
  onImageChange,
  language,
  model,
  onModelChange,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  streaming: boolean;
  onStop: () => void;
  mode: ModeId;
  onModeChange: (mode: ModeId) => void;
  deep: boolean;
  onDeepChange: (deep: boolean) => void;
  image: UploadedImage | null;
  onImageChange: (image: UploadedImage | null) => void;
  language: "auto" | "en" | "hi";
  model: ModelId;
  onModelChange: (model: ModelId) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voiceBaseRef = useRef("");
  const [uploading, setUploading] = useState(false);
  const [listening, setListening] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [localModels, setLocalModels] = useState<LocalModelOption[]>([]);
  const [scanningLocal, setScanningLocal] = useState(false);
  const [localScanError, setLocalScanError] = useState<string | null>(null);

  const activeMode = MODES[mode] ?? MODES.general;
  const selectedModelLabel = modelLabel(model);
  const readyLocalCount = localModels.filter((m) => m.status === "ready").length;
  const overLimit = value.length > MAX_CHARS;
  const canSend = value.trim().length > 0 && !overLimit && !uploading;
  const showCount = value.length > MAX_CHARS * 0.7;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, [value]);

  useEffect(() => {
    void scanLocalModels(false);
    // Scan once when the composer mounts; the Rescan button refreshes on demand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  async function scanLocalModels(announce: boolean) {
    if (scanningLocal) return;
    setScanningLocal(true);
    try {
      const scan = await fetchLocalModels();
      setLocalModels(scan.models);
      setLocalScanError(null);
      if (announce) {
        const ready = scan.models.filter((m) => m.status === "ready").length;
        toast.success("Local models rescanned", {
          description:
            ready > 0
              ? `${ready} model${ready === 1 ? "" : "s"} ready to use on this computer.`
              : "No running local runtime models found. Disk downloads are listed with hints.",
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Local models could not be scanned.";
      setLocalScanError(message);
      if (announce) toast.error(message);
    } finally {
      setScanningLocal(false);
    }
  }

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const prepared = await compressImage(file);
      const form = new FormData();
      form.append("file", prepared);
      const response = await fetch("/api/images", { method: "POST", body: form });
      const data = (await response.json()) as {
        attachment?: UploadedImage;
        error?: string;
      };
      if (!response.ok || !data.attachment) {
        throw new Error(data.error || "The image could not be uploaded.");
      }
      onImageChange({
        ...data.attachment,
        url: data.attachment.url || `/api/images/${data.attachment.id}`,
        name: prepared.name,
      });
      toast.success("Image attached", {
        description: "Add a question so LifePilot knows what to look for.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Attach an image file.");
      return;
    }
    void uploadFile(file);
  }

  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Constructor) {
      toast.error("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }

    const recognition = new Constructor();
    recognitionRef.current = recognition;
    recognition.lang = language === "hi" ? "hi-IN" : "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    voiceBaseRef.current = value ? `${value.trimEnd()} ` : "";

    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0]?.transcript ?? "";
      }
      onChange(`${voiceBaseRef.current}${transcript}`.slice(0, MAX_CHARS));
    };
    recognition.onerror = (event) => {
      setListening(false);
      const message = VOICE_ERRORS[event.error] ?? "Voice input stopped. Please try again.";
      if (event.error !== "aborted") toast.error(message);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      textareaRef.current?.focus();
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      toast.error("Voice input could not start. Please try again.");
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (streaming) return;
      if (canSend) onSend();
    }
  }

  return (
    <div
      className={cn(
        "relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-soft transition-all focus-within:border-[var(--primary)]/45 focus-within:shadow-lift",
        dragging && "border-[var(--primary)] bg-[var(--primary)]/5",
      )}
      onDragOver={(event) => {
        event.preventDefault();
        if (event.dataTransfer.types.includes("Files")) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
    >
      {image ? (
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-3 py-2.5">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]">
            <Image
              src={image.url}
              alt="Attached image preview"
              width={image.width ?? 80}
              height={image.height ?? 80}
              className="size-full object-cover"
              unoptimized
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{image.name || "Attached image"}</p>
            <p className="text-[0.65rem] text-[var(--muted)]">
              {image.width && image.height ? `${image.width}×${image.height} · ` : ""}
              Ready to send
            </p>
          </div>
          <button
            type="button"
            onClick={() => onImageChange(null)}
            className="rounded-full p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--danger)]"
            aria-label="Remove attached image"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      <div className="px-3 pt-2.5">
        <label htmlFor="chat-composer" className="sr-only">
          Message LifePilot
        </label>
        <textarea
          id="chat-composer"
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value.slice(0, MAX_CHARS + 200))}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={
            mode === "code"
              ? "Paste an error, describe a build, or ask for a review…"
              : mode === "build"
                ? "Describe your project or deployment question…"
                : "Ask anything — simple or complicated…"
          }
          className="scrollbar-thin max-h-[200px] min-h-[2.5rem] w-full resize-none bg-transparent py-1 text-[0.9375rem] leading-relaxed outline-none placeholder:text-[var(--muted)]"
          aria-describedby="composer-help"
        />
      </div>

      <div className="flex items-center gap-1 px-2 pb-2 pt-1">
        <DropdownMenu.Root open={modeOpen} onOpenChange={setModeOpen}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
              aria-label={`Mode: ${activeMode.label}. Change mode`}
            >
              <ModeIcon name={activeMode.icon} className="size-3.5" />
              <span className="hidden xs:inline">{activeMode.label}</span>
              <ChevronDown className="size-3" aria-hidden="true" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              sideOffset={8}
              align="start"
              className="z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lift data-[state=open]:animate-fade-in"
            >
              <DropdownMenu.Label className="px-2.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                Choose a mode
              </DropdownMenu.Label>
              {UI_MODE_LIST.map((item) => (
                <DropdownMenu.Item
                  key={item.id}
                  onSelect={() => {
                    onModeChange(item.id);
                    setModeOpen(false);
                    textareaRef.current?.focus();
                  }}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 outline-none transition-colors data-[highlighted]:bg-[var(--surface-2)]",
                    item.id === mode && "bg-[var(--surface-2)]",
                  )}
                >
                  <span
                    className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: item.softColor, color: item.color }}
                  >
                    <ModeIcon name={item.icon} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-[0.68rem] leading-snug text-[var(--muted)]">
                      {item.blurb}
                    </span>
                  </span>
                  {item.id === mode ? (
                    <Check className="mt-1 size-3.5 text-[var(--primary)]" aria-hidden="true" />
                  ) : null}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
              aria-label={`Model: ${selectedModelLabel}. Change model`}
            >
              <span className="hidden xs:inline">{selectedModelLabel}</span>
              <ChevronDown className="size-3" aria-hidden="true" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              sideOffset={8}
              align="start"
              className="z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lift data-[state=open]:animate-fade-in"
            >
              <DropdownMenu.Label className="px-2.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                Built-in models
              </DropdownMenu.Label>
              {MODEL_LIST.map((item) => (
                <DropdownMenu.Item
                  key={item.id}
                  onSelect={() => {
                    onModelChange(item.id);
                    textareaRef.current?.focus();
                  }}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 outline-none transition-colors data-[highlighted]:bg-[var(--surface-2)]",
                    model === item.id && "bg-[var(--surface-2)]",
                  )}
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md" style={{ backgroundColor: item.softColor, color: item.color }}>
                    <List className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-[0.68rem] leading-snug text-[var(--muted)]">{item.blurb}</span>
                  </span>
                  {model === item.id ? (
                    <Check className="mt-1 size-3.5 text-[var(--primary)]" aria-hidden="true" />
                  ) : null}
                </DropdownMenu.Item>
              ))}

              <div className="my-1.5 h-px bg-[var(--border)]" aria-hidden="true" />
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                <DropdownMenu.Label className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  My Computer (Local){readyLocalCount > 0 ? ` · ${readyLocalCount} ready` : ""}
                </DropdownMenu.Label>
                <DropdownMenu.Item
                  onSelect={(event) => {
                    event.preventDefault();
                    void scanLocalModels(true);
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.62rem] font-medium text-[var(--primary)] outline-none transition-colors hover:bg-[var(--primary)]/10 data-[highlighted]:bg-[var(--primary)]/10"
                  aria-label="Rescan Local Models"
                >
                  <RefreshCw className={cn("size-3", scanningLocal && "animate-spin")} />
                  Rescan
                </DropdownMenu.Item>
              </div>

              {localScanError ? (
                <p className="flex items-start gap-1.5 px-2.5 pb-2 text-[0.65rem] leading-snug text-[var(--warning)]">
                  <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                  {localScanError}
                </p>
              ) : null}

              {localModels.length === 0 && !scanningLocal ? (
                <p className="px-2.5 pb-2 text-[0.68rem] leading-snug text-[var(--muted)]">
                  No local models found yet. Start Ollama or LM Studio, then choose Rescan.
                </p>
              ) : null}

              {scanningLocal && localModels.length === 0 ? (
                <p className="px-2.5 pb-2 text-[0.68rem] text-[var(--muted)]">Scanning this computer…</p>
              ) : null}

              {localModels.map((item) => {
                const ready = item.status === "ready";
                const runtimeLabel =
                  item.runtime === "ollama"
                    ? "Ready via Ollama"
                    : item.runtime === "lmstudio"
                      ? "Ready via LM Studio"
                      : "Downloaded on disk";
                return (
                  <DropdownMenu.Item
                    key={item.id}
                    disabled={!ready}
                    onSelect={() => {
                      if (!ready) return;
                      onModelChange(item.id as ModelId);
                      textareaRef.current?.focus();
                    }}
                    className={cn(
                      "flex items-start gap-2.5 rounded-lg px-2.5 py-2 outline-none transition-colors data-[highlighted]:bg-[var(--surface-2)]",
                      ready ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                      model === item.id && "bg-[var(--surface-2)]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
                        ready ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--surface-2)] text-[var(--muted)]",
                      )}
                    >
                      {ready ? <CheckCircle2 className="size-3.5" /> : <HardDrive className="size-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">{item.label}</span>
                      <span className="mt-0.5 block text-[0.68rem] leading-snug text-[var(--muted)]">
                        {ready
                          ? `${runtimeLabel}${item.sizeLabel ? ` · ${item.sizeLabel}` : ""}${item.details ? ` · ${item.details}` : ""}`
                          : item.serveHint || item.details || runtimeLabel}
                      </span>
                    </span>
                    {model === item.id ? (
                      <Check className="mt-1 size-3.5 text-[var(--primary)]" aria-hidden="true" />
                    ) : null}
                  </DropdownMenu.Item>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <span className="h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || streaming}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] disabled:opacity-50"
          aria-label="Attach an image"
          title="Attach an image"
        >
          {uploading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ImagePlus className="size-3.5" />
          )}
          <span className="hidden sm:inline">{uploading ? "Uploading" : "Image"}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(event) => handleFiles(event.target.files)}
        />

        <button
          type="button"
          onClick={toggleVoice}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] font-medium transition-colors",
            listening
              ? "bg-[var(--danger-soft)] text-[var(--danger)]"
              : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
          )}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          aria-pressed={listening}
          title="Voice input"
        >
          {listening ? (
            <span className="relative flex size-3.5 items-center justify-center">
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-[var(--danger)]/40" />
              <Mic className="relative size-3.5" />
            </span>
          ) : (
            <Mic className="size-3.5" />
          )}
          <span className="hidden sm:inline">{listening ? "Listening" : "Voice"}</span>
        </button>

        <button
          type="button"
          onClick={() => onDeepChange(!deep)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.72rem] font-medium transition-colors",
            deep
              ? "bg-[var(--accent-soft)] text-[var(--warning)]"
              : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
          )}
          aria-pressed={deep}
          aria-label="Deep answer"
          title="Deep answer — take more time and go further"
        >
          <Brain className="size-3.5" />
          <span className="hidden sm:inline">Deep</span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          {showCount ? (
            <span
              className={cn(
                "text-[0.65rem] tabular-nums",
                overLimit ? "font-semibold text-[var(--danger)]" : "text-[var(--muted)]",
              )}
              aria-live="polite"
            >
              {value.length.toLocaleString()}/{MAX_CHARS.toLocaleString()}
            </span>
          ) : null}

          {streaming ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex size-9 items-center justify-center rounded-full bg-[var(--foreground)] text-[var(--background)] transition-transform hover:scale-105"
              aria-label="Stop generating"
              title="Stop generating"
            >
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!canSend}
              className="inline-flex size-9 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-soft transition-all hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:opacity-35"
              aria-label="Send message"
              title="Send message"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 px-3 pb-2">
        <p id="composer-help" className="text-[0.62rem] leading-relaxed text-[var(--muted)]">
          {runtimeHelp(mode)}
        </p>
        <p className="hidden shrink-0 text-[0.62rem] text-[var(--muted)] sm:block">
          Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </div>
  );
}

function runtimeHelp(mode: ModeId) {
  const disclaimer = MODES[mode]?.disclaimer;
  if (disclaimer) return disclaimer;
  return "LifePilot can make mistakes. Check important details.";
}
