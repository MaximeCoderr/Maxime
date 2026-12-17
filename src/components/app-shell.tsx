"use client";

import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, Plus, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Sidebar } from "@/components/sidebar";
import type { ProviderRuntime } from "@/lib/ai/types";
import type { ConversationSummary } from "@/types/chat";

export function AppShell({
  children,
  conversations,
  provider,
}: {
  children: ReactNode;
  conversations: ConversationSummary[];
  provider: ProviderRuntime;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        document.getElementById("chat-composer")?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--background)]">
      <aside className="hidden w-[280px] shrink-0 border-r border-[var(--border)] lg:block">
        <Sidebar initialConversations={conversations} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 lg:hidden">
          <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
                aria-label="Open navigation"
              >
                <Menu className="size-5" />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
              <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-[86vw] max-w-[320px] overflow-hidden border-r border-[var(--border)] shadow-lift outline-none">
                <Dialog.Title className="sr-only">Navigation</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Conversations and settings.
                </Dialog.Description>
                <Sidebar
                  initialConversations={conversations}
                  onNavigate={() => setMobileOpen(false)}
                  onClose={() => setMobileOpen(false)}
                />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <div className="flex flex-1 items-center justify-center">
            <Brand href="/chat" />
          </div>
          <Link
            href="/chat"
            className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]"
            aria-label="New chat"
          >
            <Plus className="size-5" />
          </Link>
        </header>

        {provider.demo ? (
          <div className="flex shrink-0 items-center gap-2 border-b border-[var(--border)] bg-[var(--warning-soft)] px-4 py-2 text-[0.72rem] font-medium text-[var(--warning)]">
            <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
            <p className="min-w-0 flex-1 truncate sm:whitespace-normal">
              <span className="font-semibold">Demo mode</span> — replies are pre-written samples,
              not a live AI model.
            </p>
            <Link
              href="/settings#ai-provider"
              className="shrink-0 rounded-full border border-current/25 px-2.5 py-1 text-[0.68rem] font-semibold transition-colors hover:bg-[var(--surface)]"
            >
              Set up local AI
            </Link>
          </div>
        ) : null}

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
