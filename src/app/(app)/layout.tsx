import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentUserWithProfile } from "@/lib/auth/current-user";
import { resolveProviderRuntime } from "@/lib/ai/config";
import { listConversations } from "@/lib/services/conversations";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const data = await getCurrentUserWithProfile();
  if (!data) redirect("/sign-in");

  const conversations = await listConversations(data.user.id, { limit: 60 });
  const provider = resolveProviderRuntime();

  return (
    <AppShell conversations={conversations} provider={provider}>
      {children}
    </AppShell>
  );
}
