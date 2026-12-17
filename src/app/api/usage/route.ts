import { requireUser } from "@/lib/auth/current-user";
import { handleApiError, jsonNoStore } from "@/lib/api/response";
import { getUsageSummary } from "@/lib/services/usage";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const usage = await getUsageSummary(user.id);
    return jsonNoStore({ usage });
  } catch (error) {
    return handleApiError(error);
  }
}
