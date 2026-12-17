import { requireUser } from "@/lib/auth/current-user";
import { handleApiError, jsonError, jsonNoStore, readJson } from "@/lib/api/response";
import { conversationPatchSchema } from "@/lib/validation";
import {
  deleteConversation,
  getConversationDetail,
  renameConversation,
} from "@/lib/services/conversations";
import { getDb } from "@/lib/db";
import { conversations } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const conversation = await getConversationDetail(user.id, id);
    if (!conversation) {
      return jsonError("Conversation not found.", 404, "conversation_not_found");
    }
    return jsonNoStore({ conversation });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const payload = await readJson(request);
    const parsed = conversationPatchSchema.safeParse(payload);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    if (parsed.data.title) {
      const updated = await renameConversation(user.id, id, parsed.data.title);
      if (!updated) return jsonError("Conversation not found.", 404, "conversation_not_found");
      return jsonNoStore({ conversation: updated });
    }

    const db = await getDb();
    const [updated] = await db
      .update(conversations)
      .set({
        ...(parsed.data.mode ? { mode: parsed.data.mode } : {}),
        ...(parsed.data.isArchived !== undefined ? { isArchived: parsed.data.isArchived } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(conversations.id, id), eq(conversations.userId, user.id)))
      .returning();

    if (!updated) return jsonError("Conversation not found.", 404, "conversation_not_found");
    return jsonNoStore({ conversation: { id: updated.id, mode: updated.mode } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const deleted = await deleteConversation(user.id, id);
    if (!deleted) return jsonError("Conversation not found.", 404, "conversation_not_found");
    return jsonNoStore({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
