import { ZodError } from "zod";
import { UnauthorizedError } from "@/lib/auth/current-user";
import { UploadError } from "@/lib/services/attachments";
import { AIProviderError } from "@/lib/ai/types";

interface ApiErrorBody {
  error: string;
  code?: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function jsonError(message: string, status = 400, code?: string) {
  return Response.json({ error: message, code } satisfies ApiErrorBody, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function jsonNoStore(data: unknown, init?: ResponseInit) {
  return Response.json(data, {
    ...init,
    headers: {
      "Cache-Control": "no-store",
      ...(init?.headers ?? {}),
    },
  });
}

export function firstZodMessage(error: ZodError) {
  const issue = error.issues[0];
  if (!issue) return "Check the request and try again.";
  return issue.message;
}

export function handleApiError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return jsonError("You need to sign in to continue.", 401, "unauthorized");
  }
  if (error instanceof ApiError) {
    return jsonError(error.message, error.status, error.code);
  }
  if (error instanceof UploadError) {
    return jsonError(error.message, error.status, "upload_error");
  }
  if (error instanceof ZodError) {
    return jsonError(firstZodMessage(error), 400, "invalid_request");
  }
  if (error instanceof AIProviderError) {
    console.error("AI provider error", error);
    return jsonError(error.message, error.status && error.status < 500 ? 502 : 503, error.code);
  }
  console.error("Unhandled API error", error);
  return jsonError("Something went wrong on our side. Please try again.", 500, "internal_error");
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError("Send a valid JSON body.", 400, "invalid_json");
  }
}
