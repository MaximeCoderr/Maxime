import { requireUser } from "@/lib/auth/current-user";
import { handleApiError, jsonError, jsonNoStore } from "@/lib/api/response";
import { checkUploadRateLimit } from "@/lib/services/rate-limit";
import { saveImageAttachment, UploadError } from "@/lib/services/attachments";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || 3_145_728);
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > maxBytes + 512_000) {
      return jsonError(
        `That image is too large. The limit is ${(maxBytes / 1024 / 1024).toFixed(1)} MB.`,
        413,
        "file_too_large",
      );
    }

    const allowed = await checkUploadRateLimit(user.id);
    if (!allowed) {
      return jsonError("Too many uploads. Please wait a minute and try again.", 429, "rate_limited");
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return jsonError("Upload a file using multipart form data.", 400, "invalid_form");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Choose an image to upload.", 400, "missing_file");
    }

    const saved = await saveImageAttachment(user.id, file);
    return jsonNoStore(
      {
        attachment: {
          id: saved.id,
          mimeType: saved.mimeType,
          width: saved.width,
          height: saved.height,
          size: saved.size,
          url: `/api/images/${saved.id}`,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof UploadError) {
      return jsonError(error.message, error.status, "upload_error");
    }
    return handleApiError(error);
  }
}
