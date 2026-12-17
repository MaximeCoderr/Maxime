"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";

export function DataPrivacy() {
  const router = useRouter();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function deleteAccount() {
    setError(null);
    if (confirmation !== "DELETE") {
      setError('Type DELETE in capital letters to confirm.');
      throw new Error("confirmation");
    }
    setDeleting(true);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE" }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "The account could not be deleted.");
      toast.success("Your LifePilot account data was deleted.");
      try {
        await signOut();
      } catch {
        // The Clerk account may already be gone.
      }
      router.replace("/");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "The account could not be deleted.";
      setError(message);
      toast.error(message);
      throw err;
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
          <ShieldCheck className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold">Your data</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
            Your conversations and images are tied to your account. You can export everything or
            delete it permanently.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href="/api/account/export"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-[0.78rem] font-semibold transition-colors hover:bg-[var(--surface-2)]"
        >
          <Download className="size-3.5" />
          Export my data
        </a>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setConfirmation("");
            setError(null);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--danger)]/30 px-4 py-2 text-[0.78rem] font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
        >
          <Trash2 className="size-3.5" />
          Delete account
        </button>
      </div>

      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setConfirmation("");
            setError(null);
          }
        }}
        title="Delete your account?"
        description="This removes your conversations, messages, images, and preferences. It cannot be undone."
        confirmLabel={deleting ? "Deleting…" : "Delete permanently"}
        destructive
        onConfirm={deleteAccount}
      >
        <div>
          <label htmlFor="delete-confirmation" className="text-[0.75rem] font-medium">
            Type <span className="font-mono font-bold">DELETE</span> to confirm
          </label>
          <input
            id="delete-confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-sm outline-none focus:border-[var(--danger)] focus:ring-2 focus:ring-[var(--danger)]/20"
          />
          {error ? <p className="mt-2 text-xs text-[var(--danger)]">{error}</p> : null}
          {deleting ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <Loader2 className="size-3 animate-spin" /> Removing your data…
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
    </section>
  );
}
