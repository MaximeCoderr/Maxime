import { requireUser } from "@/lib/auth/current-user";
import { handleApiError, jsonError } from "@/lib/api/response";
import { getOwnedAttachment } from "@/lib/services/attachments";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const attachment = await getOwnedAttachment(user.id, id);
    if (!attachment) {
      return jsonError("Image not found.", 404, "image_not_found");
    }

    const bytes = new Uint8Array(attachment.data);
    return new Response(bytes, {
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, max-age=3600",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
