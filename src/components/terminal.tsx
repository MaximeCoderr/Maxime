"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowRight, Terminal as TerminalIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

const COMMANDS: Record<string, string[]> = {
  help: [
    "Available commands:",
    "  help        Show this help message",
    "  clear       Clear the terminal screen",
    "  whoami      Show current user",
    "  date        Show current date and time",
    "  settings    Open LifePilot settings",
    "  chat        Open a new chat",
    "  ollama      Check Ollama model status",
    "  theme       List available themes",
  ],
  whoami: ["You are logged in as a LifePilot user."],
  settings: ["Opening LifePilot settings... Navigate to /settings to customize your profile."],
  chat: ["Opening a new chat... Navigate to /chat to start a conversation."],
  ollama: [
    "Ollama is running locally.",
    "Model: qwen2.5-coder:7b",
    "Endpoint: http://127.0.0.1:11434/v1",
    "Run: npm run local:ai to start the local model server.",
  ],
  theme: ["Themes: system, light, dark"],
};

function runCommand(input: string): string[] {
  const trimmed = input.trim();
  if (!trimmed) return [];
  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();

  if (cmd in COMMANDS) {
    return COMMANDS[cmd];
  }

  if (cmd === "clear") {
    return ["__CLEAR__"];
  }

  return [`Command not found: ${cmd}`, "Type 'help' for available commands."];
}

export function Terminal() {
  const [lines, setLines] = useState<string[]>([
    "LifePilot Terminal v0.1.0",
    "Type 'help' for available commands.",
    "",
  ]);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const append = useCallback((text: string) => {
    setLines((prev) => [...prev, text]);
  }, []);

  const scrollBottom = useCallback(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    append(`> ${trimmed}`);

    const output = runCommand(trimmed);
    if (output.includes("__CLEAR__")) {
      setLines([`> ${trimmed}`, ""]);
      inputRef.current?.focus();
      return;
    }
    output.forEach((line) => append(line));
    append("");

    setInput("");
    inputRef.current?.focus();
    scrollBottom();
  };

  return (
    <section
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-5 shadow-soft"
      ref={scrollRef}
    >
      <div className="flex items-center gap-2 mb-4">
        <TerminalIcon className="size-4 text-[var(--muted)]" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-[var(--foreground)]">Terminal</h3>
        <span className="ml-auto text-[0.7rem] font-medium text-[var(--muted)]">
          LifePilot Ai
        </span>
      </div>

      <div className="h-64 overflow-y-auto border border-[var(--border)] rounded-xl bg-[var(--surface)] p-3 text-xs font-mono text-[var(--muted)] mb-4 leading-relaxed">
        {lines.map((line, index) => (
          <div key={index} className="break-all whitespace-pre-wrap">
            {line}
          </div>
        ))}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <span className="shrink-0 text-[var(--primary)] font-mono text-xs">
          lifepilot $
        </span>
        <input
          ref={inputRef}
          autoFocus
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="flex-1 bg-transparent border-none outline-none text-[var(--foreground)] text-xs font-mono placeholder-[var(--muted)]"
          placeholder="Type a command…"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className={cn(
            "inline-flex items-center justify-center size-8 rounded-lg border transition-colors",
            !input.trim()
              ? "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-2)] disabled:opacity-50"
              : "border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)]",
          )}
          aria-label="Run command"
        >
          {!input.trim() ? (
            <X className="size-3.5" aria-hidden="true" />
          ) : (
            <ArrowRight className="size-3.5" aria-hidden="true" />
          )}
        </button>
      </form>

      <p className="mt-2 text-[0.68rem] text-[var(--muted)]">
        Commands: <span className="text-[var(--primary)] cursor-pointer hover:underline">help</span>,{" "}
        <span className="text-[var(--primary)] cursor-pointer hover:underline">clear</span>,{" "}
        <span className="text-[var(--primary)] cursor-pointer hover:underline">whoami</span>,{" "}
        <span className="text-[var(--primary)] cursor-pointer hover:underline">settings</span>,{" "}
        <span className="text-[var(--primary)] cursor-pointer hover:underline">chat</span>,{" "}
        <span className="text-[var(--primary)] cursor-pointer hover:underline">ollama</span>,{" "}
        <span className="text-[var(--primary)] cursor-pointer hover:underline">theme</span>
      </p>
    </section>
  );
}
