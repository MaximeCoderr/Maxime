import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { fileTypeFromBuffer } from "file-type";
import { imageSize } from "image-size";
import { getDb } from "@/lib/db";
import { attachments, type AttachmentRow } from "@/lib/db/schema";

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const ACCEPTED_IMAGE_LABEL = "JPEG, PNG, WebP, or GIF";

export class UploadError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "UploadError";
    this.status = status;
  }
}

export interface SavedAttachment {
  id: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
}

export async function saveImageAttachment(
  userId: string,
  file: File,
): Promise<SavedAttachment> {
  const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || 3_145_728);
  if (!file || file.size === 0) {
    throw new UploadError("Choose an image to upload.");
  }
  if (file.size > maxBytes) {
    throw new UploadError(
      `That image is too large. The limit is ${(maxBytes / 1024 / 1024).toFixed(1)} MB.`,
      413,
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());

  // Verify the real file signature instead of trusting the browser MIME type.
  let detected: Awaited<ReturnType<typeof fileTypeFromBuffer>>;
  try {
    detected = await fileTypeFromBuffer(buffer);
  } catch {
    throw new UploadError("That file could not be read. Try another image.");
  }
  if (!detected || !ALLOWED_IMAGE_TYPES.has(detected.mime)) {
    throw new UploadError(`Only ${ACCEPTED_IMAGE_LABEL} images are supported.`);
  }

  let width: number | null = null;
  let height: number | null = null;
  try {
    const dimensions = imageSize(buffer);
    width = dimensions.width ?? null;
    height = dimensions.height ?? null;
  } catch {
    throw new UploadError("That image could not be read. Try a different file.");
  }

  const db = await getDb();
  const [row] = await db
    .insert(attachments)
    .values({
      userId,
      messageId: null,
      mimeType: detected.mime,
      size: buffer.byteLength,
      width,
      height,
      data: buffer,
    })
    .returning({
      id: attachments.id,
      mimeType: attachments.mimeType,
      size: attachments.size,
      width: attachments.width,
      height: attachments.height,
    });

  return row;
}

export async function getOwnedAttachment(
  userId: string,
  attachmentId: string,
): Promise<AttachmentRow | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(attachments)
    .where(and(eq(attachments.id, attachmentId), eq(attachments.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function attachUnusedImageToMessage(options: {
  userId: string;
  attachmentId: string;
  messageId: string;
}) {
  const db = await getDb();
  const [row] = await db
    .update(attachments)
    .set({ messageId: options.messageId })
    .where(
      and(
        eq(attachments.id, options.attachmentId),
        eq(attachments.userId, options.userId),
        isNull(attachments.messageId),
      ),
    )
    .returning({ id: attachments.id, mimeType: attachments.mimeType });
  return row ?? null;
}

export function isImageMimeType(mimeType: string) {
  return ALLOWED_IMAGE_TYPES.has(mimeType);
}

export function bytesToBase64(bytes: Uint8Array) {
  return Buffer.from(bytes).toString("base64");
}
