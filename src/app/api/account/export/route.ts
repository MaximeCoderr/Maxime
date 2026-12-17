import { asc, eq } from "drizzle-orm";
import { requireUser, getOrCreateProfile } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import {
  attachments,
  conversations,
  feedback,
  messages,
  usageEvents,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/api/response";
import { formatDate } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const profile = await getOrCreateProfile(user.id);
    const db = await getDb();

    const [conversationRows, messageRows, attachmentRows, feedbackRows, usageRows] =
      await Promise.all([
        db.select().from(conversations).where(eq(conversations.userId, user.id)),
        db.select().from(messages).where(eq(messages.userId, user.id)).orderBy(asc(messages.createdAt)),
        db
          .select({
            id: attachments.id,
            messageId: attachments.messageId,
            mimeType: attachments.mimeType,
            size: attachments.size,
            width: attachments.width,
            height: attachments.height,
            createdAt: attachments.createdAt,
          })
          .from(attachments)
          .where(eq(attachments.userId, user.id)),
        db.select().from(feedback).where(eq(feedback.userId, user.id)),
        db.select().from(usageEvents).where(eq(usageEvents.userId, user.id)),
      ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      about:
        "This export contains your LifePilot AI account data. Image bytes are not included; image URLs require an active session.",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        imageUrl: user.imageUrl,
        createdAt: user.createdAt,
      },
      profile: {
        displayName: profile.displayName,
        language: profile.language,
        skillLevel: profile.skillLevel,
        diet: profile.diet,
        fitnessLevel: profile.fitnessLevel,
        goals: profile.goals,
        customInstructions: profile.customInstructions,
        theme: profile.theme,
        voiceEnabled: profile.voiceEnabled,
        onboardingComplete: profile.onboardingComplete,
      },
      conversations: conversationRows.map((row) => ({
        id: row.id,
        title: row.title,
        mode: row.mode,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        lastMessageAt: row.lastMessageAt,
        messages: messageRows
          .filter((message) => message.conversationId === row.id)
          .map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
            mode: message.mode,
            status: message.status,
            provider: message.provider,
            model: message.model,
            createdAt: message.createdAt,
            attachments: attachmentRows
              .filter((attachment) => attachment.messageId === message.id)
              .map((attachment) => ({
                id: attachment.id,
                mimeType: attachment.mimeType,
                size: attachment.size,
                width: attachment.width,
                height: attachment.height,
                url: `/api/images/${attachment.id}`,
              })),
            feedback: feedbackRows.find((entry) => entry.messageId === message.id)?.rating ?? null,
          })),
      })),
      usage: usageRows.map((row) => ({
        kind: row.kind,
        mode: row.mode,
        provider: row.provider,
        model: row.model,
        inputTokens: row.inputTokens,
        outputTokens: row.outputTokens,
        estimatedCostUsd: row.estimatedCostUsd,
        createdAt: row.createdAt,
      })),
    };

    const filename = `lifepilot-export-${formatDate(new Date(), {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).replace(/\//g, "-")}.json`;

    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
