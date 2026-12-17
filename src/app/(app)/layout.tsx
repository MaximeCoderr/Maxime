import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentUserWithProfile } from "@/lib/auth/current-user";
import { resolveProviderRuntime } from "@/lib/ai/config";
import { listConversations } from "@/lib/services/conversations";

const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const provider = resolveProviderRuntime();

  if (!hasClerk) {
    return (
      <AppShell conversations={[]} provider={provider}>
        {children}
      </AppShell>
    );
  }

  const data = await getCurrentUserWithProfile();
  if (!data) redirect("/sign-in");

  const conversations = await listConversations(data.user.id, { limit: 60 });

  return (
    <AppShell conversations={conversations} provider={provider}>
      {children}
    </AppShell>
  );
}
