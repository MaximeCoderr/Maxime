import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/chat-view";
import { getCurrentUserWithProfile } from "@/lib/auth/current-user";
import { getConversationDetail } from "@/lib/services/conversations";
import { resolveProviderRuntime } from "@/lib/ai/config";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return { title: "Conversation not found" };
  const data = await getCurrentUserWithProfile();
  if (!data) return { title: "Chat" };
  const conversation = await getConversationDetail(data.user.id, id);
  return { title: conversation?.title ?? "Chat" };
}

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const data = await getCurrentUserWithProfile();
  if (!data) return null;

  const conversation = await getConversationDetail(data.user.id, id);
  if (!conversation) notFound();

  const provider = resolveProviderRuntime();

  return (
    <ChatView
      key={conversation.id}
      initialConversation={conversation}
      initialMode={conversation.mode}
      userName={data.profile.displayName || data.user.name}
      language={data.profile.language as "auto" | "en" | "hi"}
      demo={provider.demo}
      voiceEnabled={data.profile.voiceEnabled}
    />
  );
}
