import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { feedback, messages } from "@/lib/db/schema";
import { handleApiError, jsonError, jsonNoStore, readJson } from "@/lib/api/response";
import { feedbackSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const payload = await readJson(request);
    const parsed = feedbackSchema.safeParse(payload);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const db = await getDb();
    const [message] = await db
      .select({ id: messages.id, role: messages.role })
      .from(messages)
      .where(and(eq(messages.id, parsed.data.messageId), eq(messages.userId, user.id)))
      .limit(1);

    if (!message) {
      return jsonError("Message not found.", 404, "message_not_found");
    }
    if (message.role !== "assistant") {
      return jsonError("Feedback can only be added to assistant messages.", 400, "invalid_message");
    }

    await db
      .insert(feedback)
      .values({
        messageId: message.id,
        userId: user.id,
        rating: parsed.data.rating,
        reason: parsed.data.reason,
      })
      .onConflictDoUpdate({
        target: [feedback.messageId, feedback.userId],
        set: {
          rating: parsed.data.rating,
          reason: parsed.data.reason,
        },
      });

    return jsonNoStore({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
