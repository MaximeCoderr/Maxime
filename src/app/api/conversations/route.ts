import { requireUser } from "@/lib/auth/current-user";
import { handleApiError, jsonNoStore, readJson } from "@/lib/api/response";
import { conversationCreateSchema } from "@/lib/validation";
import {
  createConversation,
  listConversations,
} from "@/lib/services/conversations";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const query = url.searchParams.get("q") ?? undefined;
    const limit = Number(url.searchParams.get("limit") || 60);
    const conversations = await listConversations(user.id, {
      query,
      limit: Number.isFinite(limit) ? limit : 60,
    });
    return jsonNoStore({ conversations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const payload = await readJson(request);
    const parsed = conversationCreateSchema.safeParse(payload);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }
    const conversation = await createConversation(user.id, {
      mode: parsed.data.mode,
      title: parsed.data.title,
    });
    return jsonNoStore(
      {
        conversation: {
          id: conversation.id,
          title: conversation.title,
          mode: conversation.mode,
          preview: "No messages yet",
          createdAt: conversation.createdAt.toISOString(),
          updatedAt: conversation.updatedAt.toISOString(),
          lastMessageAt: conversation.lastMessageAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
