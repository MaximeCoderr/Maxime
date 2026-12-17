"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MessageSquare,
  Pencil,
  Plus,
  Settings,
  Trash2,
  User,
  X,
  Zap,
  Puzzle,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Brand } from "@/components/brand";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { MODES } from "@/lib/constants";
import {
  CONVERSATIONS_CHANGED_EVENT,
  NEW_CHAT_EVENT,
  notifyConversationsChanged,
} from "@/lib/stream-client";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { ConversationSummary } from "@/types/chat";

function groupConversations(conversations: ConversationSummary[]) {
  const now = Date.now();
  const groups: Array<{ label: string; items: ConversationSummary[] }> = [
    { label: "Today", items: [] },
    { label: "Previous 7 days", items: [] },
    { label: "Older", items: [] },
  ];

  for (const conversation of conversations) {
    const time = new Date(conversation.lastMessageAt).getTime();
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (now - time < 24 * 60 * 60 * 1000) groups[0].items.push(conversation);
    else if (now - time < sevenDays) groups[1].items.push(conversation);
    else groups[2].items.push(conversation);
  }

  return groups.filter((group) => group.items.length > 0);
}

function RenameDialogCard({
  conversation,
  onClose,
  onRenamed,
}: {
  conversation: ConversationSummary;
  onClose: () => void;
  onRenamed: (id: string, title: string) => void;
}) {
  const [title, setTitle] = useState(conversation.title);
  const [saving, setSaving] = useState(false);

  async function save() {
    const nextTitle = title.trim();
    if (!nextTitle) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/conversations/${conversation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nextTitle }),
      });
      if (!response.ok) throw new Error("Could not rename the conversation.");
      onRenamed(conversation.id, nextTitle);
      notifyConversationsChanged();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lift">
      <Dialog.Title className="text-base font-semibold">Rename conversation</Dialog.Title>
      <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
        Give this chat a name that is easy to find later.
      </Dialog.Description>
      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label htmlFor="conversation-title" className="sr-only">
          Conversation title
        </label>
        <input
          id="conversation-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          autoFocus
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm outline-none ring-[var(--ring)] transition focus:ring-2"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-[var(--surface-2)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Dialog.Content>
  );
}

function RenameDialog({
  conversation,
  onClose,
  onRenamed,
}: {
  conversation: ConversationSummary | null;
  onClose: () => void;
  onRenamed: (id: string, title: string) => void;
}) {
  return (
    <Dialog.Root open={!!conversation} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]" />
        {conversation ? (
          <RenameDialogCard
            key={conversation.id}
            conversation={conversation}
            onClose={onClose}
            onRenamed={onRenamed}
          />
        ) : null}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Sidebar({
  initialConversations,
  onNavigate,
  onClose,
}: {
  initialConversations: ConversationSummary[];
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [conversations, setConversations] = useState(initialConversations);
  const [syncedInitialConversations, setSyncedInitialConversations] =
    useState(initialConversations);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<ConversationSummary[] | null>(null);
  const [renaming, setRenaming] = useState<ConversationSummary | null>(null);
  const [deleting, setDeleting] = useState<ConversationSummary | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Server refreshes can deliver a fresh list; adopt it during render instead of
  // in an effect so there is no extra render with stale conversations.
  if (initialConversations !== syncedInitialConversations) {
    setSyncedInitialConversations(initialConversations);
    setConversations(initialConversations);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/conversations?limit=60", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { conversations: ConversationSummary[] };
        if (!cancelled) setConversations(data.conversations);
      } catch {
        // Keep the last known list when offline.
      }
    }

    const onChange = () => void load();
    const onFocus = () => void load();
    window.addEventListener(CONVERSATIONS_CHANGED_EVENT, onChange);
    window.addEventListener("focus", onFocus);
    void load();
    return () => {
      cancelled = true;
      window.removeEventListener(CONVERSATIONS_CHANGED_EVENT, onChange);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    const search = query.trim();
    if (!search) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/conversations?q=${encodeURIComponent(search)}&limit=30`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const data = (await response.json()) as { conversations: ConversationSummary[] };
        if (!cancelled) setResults(data.conversations);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function updateQuery(value: string) {
    setQuery(value);
    if (value.trim()) {
      setSearching(true);
    } else {
      setSearching(false);
      setResults(null);
    }
  }

  function clearSearch() {
    setQuery("");
    setSearching(false);
    setResults(null);
  }

  const visible = useMemo(
    () => results ?? conversations,
    [results, conversations],
  );
  const groups = useMemo(() => groupConversations(visible), [visible]);

  function startNewChat() {
    onNavigate?.();
    if (pathname === "/chat") {
      window.dispatchEvent(new Event(NEW_CHAT_EVENT));
    } else {
      router.push("/chat");
    }
  }

  function markRenamed(id: string, title: string) {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === id ? { ...conversation, title } : conversation,
      ),
    );
    setResults((current) =>
      current?.map((conversation) =>
        conversation.id === id ? { ...conversation, title } : conversation,
      ) ?? null,
    );
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteError(null);
    try {
      const response = await fetch(`/api/conversations/${deleting.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this conversation.");
      setConversations((current) => current.filter((item) => item.id !== deleting.id));
      setResults((current) =>
        current?.filter((item) => item.id !== deleting.id) ?? null,
      );
      if (pathname.includes(deleting.id)) {
        router.push("/chat");
      }
      notifyConversationsChanged();
      setDeleting(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete this conversation.");
      throw error;
    }
  }

  const visibleGroups = groups;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--surface)]">
      {/* Top nav items - matching image layout */}
      <div className="px-2 py-4 space-y-1">
        <div className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium text-[var(--foreground)] bg-[var(--surface-2)]">
          <Zap className="size-4 text-[var(--primary)]" />
          New Conversation
        </div>
        <div className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] transition-colors cursor-pointer" onClick={() => router.push('/automatons')}>
          <Puzzle className="size-4 text-[var(--accent)]" />
          Automatons
        </div>
        <div className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] transition-colors cursor-pointer" onClick={() => router.push('/plugins')}>
          <Puzzle className="size-4 text-[#9ca3af]" />
          Plugins
        </div>
      </div>

      <div className="px-2 pt-6 pb-1">
        <p className="px-3 text-[0.6rem] font-semibold uppercase tracking-wider text-[var(--muted)]">
          Conversations
        </p>
      </div>

      <nav className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-2 pb-4" aria-label="Conversations">
        {visibleGroups.length === 0 ? (
          <div className="mx-1 mt-4 rounded-xl border border-dashed border-[var(--border)] px-3 py-6 text-center">
            <MessageSquare className="mx-auto size-5 text-[var(--muted)]" />
            <p className="mt-2 text-xs font-medium text-[var(--foreground)]">
              No conversations yet
            </p>
            <p className="mt-1 text-[0.7rem] leading-relaxed text-[var(--muted)]">
              Start with a question, a task, or something you want to plan.
            </p>
          </div>
        ) : (
          visibleGroups.map((group) => (
            <div key={group.label} className="mb-2">
              <p
                suppressHydrationWarning
                className="px-2.5 pb-1 pt-2 text-[0.55rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]"
              >
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((conversation) => {
                  const active = pathname === `/chat/${conversation.id}`;
                  const mode = MODES[conversation.mode] ?? MODES.general;
                  return (
                    <li key={conversation.id} className="relative">
                      <Link
                        href={`/chat/${conversation.id}`}
                        onClick={() => {
                          onNavigate?.();
                          clearSearch();
                        }}
                        className={cn(
                          "flex items-center gap-2 rounded-lg py-1.5 pl-2.5 pr-4 transition-colors text-sm",
                          active
                            ? "bg-[var(--primary)]/10 text-[var(--foreground)] border border-[var(--primary)]/30"
                            : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        <span
                          className="size-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: mode.color }}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 truncate text-sm font-medium text-[var(--foreground)]">
                          {conversation.title}
                        </span>
                        <span className="ml-auto flex items-center gap-1 text-[0.6rem] text-[var(--muted)]">
                          <span className="truncate">{mode.shortLabel}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>

      <div className="border-t border-[var(--border)] px-2 py-2 mt-auto">
        <Link
          href="/settings"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.8rem] font-medium transition-colors",
            pathname === "/settings"
              ? "bg-[var(--primary)]/10 text-[var(--foreground)] border border-[var(--primary)]/30"
              : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)]",
          )}
        >
          <Settings className="size-4" aria-hidden="true" />
          Settings
        </Link>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-3 py-2.5">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-full bg-[var(--primary)] flex items-center justify-center">
            <User className="size-4 text-[var(--primary-foreground)]" aria-hidden="true" />
          </div>
          <span className="text-[0.78rem] font-medium text-[var(--foreground)] max-w-[9.5rem] truncate">
            Guest
          </span>
        </div>
        <ThemeToggle compact />
      </div>

      <RenameDialog
        conversation={renaming}
        onClose={() => setRenaming(null)}
        onRenamed={markRenamed}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
            setDeleteError(null);
          }
        }}
        title="Delete this conversation?"
        description={
          deleting
            ? `“${deleting.title}” and its messages will be permanently deleted. This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      >
        {deleteError ? <p className="text-sm text-[var(--danger)]">{deleteError}</p> : null}
      </ConfirmDialog>
    </div>
  );
}
