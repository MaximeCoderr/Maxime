import { ChatView } from "@/components/chat/chat-view";
import { getCurrentUserWithProfile } from "@/lib/auth/current-user";
import { resolveProviderRuntime } from "@/lib/ai/config";
import { isModeId } from "@/lib/constants";

export const metadata = {
  title: "Chat",
};

export default async function NewChatPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const [params, data] = await Promise.all([searchParams, getCurrentUserWithProfile()]);
  if (!data) return null;

  const provider = resolveProviderRuntime();
  const initialMode = isModeId(params.mode) ? params.mode : "general";

  return (
    <ChatView
      key="new-chat"
      initialMode={initialMode}
      userName={data.profile.displayName || data.user.name}
      language={data.profile.language as "auto" | "en" | "hi"}
      demo={provider.demo}
      voiceEnabled={data.profile.voiceEnabled}
    />
  );
}
