import "server-only";

import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  attachments,
  conversations,
  feedback,
  messages,
  type ConversationRow,
} from "@/lib/db/schema";
import type {
  ChatAttachment,
  ChatMessage,
  ConversationDetail,
  ConversationSummary,
  FeedbackRating,
} from "@/types/chat";
import type { ModeId } from "@/lib/constants";
import { titleFromMessage, truncate } from "@/lib/utils";

function iso(value: Date | string) {
  return typeof value === "string" ? new Date(value).toISOString() : value.toISOString();
}

function cleanPreview(content: string) {
  const text = content
    .replace(/```[\s\S]*?```/g, " [code] ")
    .replace(/[#>*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return truncate(text || "No messages yet", 120);
}

function serializeSummary(row: ConversationRow, preview: string): ConversationSummary {
  return {
    id: row.id,
    title: row.title,
    mode: row.mode as ModeId,
    preview,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    lastMessageAt: iso(row.lastMessageAt),
  };
}

export async function listConversations(
  userId: string,
  options?: { query?: string; limit?: number },
): Promise<ConversationSummary[]> {
  const db = await getDb();
  const limit = Math.min(Math.max(options?.limit ?? 60, 1), 100);
  const query = options?.query?.trim();
  const escaped = query?.replace(/[%_\\]/g, "\\$&");

  const conditions = [eq(conversations.userId, userId), eq(conversations.isArchived, false)];
  if (escaped) {
    const matchingConversations = db
      .select({ id: messages.conversationId })
      .from(messages)
      .where(
        and(eq(messages.userId, userId), ilike(messages.content, `%${escaped}%`)),
      );
    conditions.push(
      or(
        ilike(conversations.title, `%${escaped}%`),
        inArray(conversations.id, matchingConversations),
      )!,
    );
  }

  const rows = await db
    .select()
    .from(conversations)
    .where(and(...conditions))
    .orderBy(desc(conversations.lastMessageAt))
    .limit(limit);

  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const latest = db
    .select({
      conversationId: messages.conversationId,
      content: messages.content,
      rn: sql<number>`row_number() over (partition by ${messages.conversationId} order by ${messages.createdAt} desc)`.as(
        "rn",
      ),
    })
    .from(messages)
    .where(and(eq(messages.userId, userId), inArray(messages.conversationId, ids)))
    .as("latest_messages");

  const previewRows = await db.select().from(latest).where(eq(latest.rn, 1));
  const previewMap = new Map(previewRows.map((row) => [row.conversationId, row.content]));

  return rows.map((row) => serializeSummary(row, cleanPreview(previewMap.get(row.id) ?? "")));
}

export async function getConversationRow(
  userId: string,
  conversationId: string,
): Promise<ConversationRow | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function getConversationDetail(
  userId: string,
  conversationId: string,
): Promise<ConversationDetail | null> {
  const db = await getDb();
  const conversation = await getConversationRow(userId, conversationId);
  if (!conversation) return null;

  const messageRows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));

  const messageIds = messageRows.map((message) => message.id);
  const attachmentRows =
    messageIds.length > 0
      ? await db
          .select({
            id: attachments.id,
            messageId: attachments.messageId,
            mimeType: attachments.mimeType,
            width: attachments.width,
            height: attachments.height,
          })
          .from(attachments)
          .where(and(eq(attachments.userId, userId), inArray(attachments.messageId, messageIds)))
      : [];

  const feedbackRows =
    messageIds.length > 0
      ? await db
          .select({ messageId: feedback.messageId, rating: feedback.rating })
          .from(feedback)
          .where(and(eq(feedback.userId, userId), inArray(feedback.messageId, messageIds)))
      : [];

  const attachmentsByMessage = new Map<string, ChatAttachment[]>();
  for (const row of attachmentRows) {
    if (!row.messageId) continue;
    const list = attachmentsByMessage.get(row.messageId) ?? [];
    list.push({
      id: row.id,
      mimeType: row.mimeType,
      width: row.width,
      height: row.height,
      url: `/api/images/${row.id}`,
    });
    attachmentsByMessage.set(row.messageId, list);
  }

  const feedbackByMessage = new Map<string, FeedbackRating>(
    feedbackRows.map((row) => [row.messageId, row.rating === 1 ? 1 : -1]),
  );

  const serializedMessages: ChatMessage[] = messageRows
    .filter((message) => message.role !== "system")
    .map((message) => ({
      id: message.id,
      role: message.role as ChatMessage["role"],
      content: message.content,
      mode: message.mode as ModeId,
      status: message.status as ChatMessage["status"],
      isDeep: message.isDeep,
      createdAt: iso(message.createdAt),
      attachments: attachmentsByMessage.get(message.id) ?? [],
      feedback: feedbackByMessage.get(message.id) ?? null,
      provider: message.provider,
      model: message.model,
    }));

  const lastMessage = serializedMessages[serializedMessages.length - 1];
  return {
    ...serializeSummary(
      conversation,
      lastMessage ? cleanPreview(lastMessage.content) : "No messages yet",
    ),
    messages: serializedMessages,
  };
}

export async function createConversation(
  userId: string,
  options: { mode: ModeId; title?: string; firstMessage?: string },
): Promise<ConversationRow> {
  const db = await getDb();
  const title =
    options.title?.trim() ||
    (options.firstMessage ? titleFromMessage(options.firstMessage) : "New conversation");
  const [row] = await db
    .insert(conversations)
    .values({ userId, mode: options.mode, title })
    .returning();
  return row;
}

export async function renameConversation(
  userId: string,
  conversationId: string,
  title: string,
): Promise<ConversationSummary | null> {
  const db = await getDb();
  const [row] = await db
    .update(conversations)
    .set({ title: title.trim(), updatedAt: new Date() })
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning();
  if (!row) return null;

  const detail = await getConversationDetail(userId, conversationId);
  return serializeSummary(row, detail?.preview ?? "No messages yet");
}

export async function deleteConversation(userId: string, conversationId: string) {
  const db = await getDb();
  const deleted = await db
    .delete(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning({ id: conversations.id });
  return deleted.length > 0;
}

export async function touchConversation(
  conversationId: string,
  options?: { mode?: ModeId; title?: string },
) {
  const db = await getDb();
  const now = new Date();
  await db
    .update(conversations)
    .set({
      updatedAt: now,
      lastMessageAt: now,
      ...(options?.mode ? { mode: options.mode } : {}),
      ...(options?.title ? { title: options.title } : {}),
    })
    .where(eq(conversations.id, conversationId));
}

export async function listMessageHistory(userId: string, conversationId: string) {
  const db = await getDb();
  return db
    .select()
    .from(messages)
    .where(and(eq(messages.userId, userId), eq(messages.conversationId, conversationId)))
    .orderBy(asc(messages.createdAt));
}
