import { eq } from "drizzle-orm";
import { clerkClient } from "@clerk/nextjs/server";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { handleApiError, jsonError, jsonNoStore, readJson } from "@/lib/api/response";
import { accountDeleteSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const payload = await readJson(request);
    const parsed = accountDeleteSchema.safeParse(payload);
    if (!parsed.success) {
      return jsonError('Type DELETE to confirm account deletion.', 400, "confirmation_required");
    }

    const db = await getDb();
    await db.delete(users).where(eq(users.id, user.id));

    let clerkDeleted = false;
    try {
      const client = await clerkClient();
      await client.users.deleteUser(user.clerkId);
      clerkDeleted = true;
    } catch (error) {
      console.error("Could not delete Clerk user after database deletion", error);
    }

    return jsonNoStore({
      deleted: true,
      clerkDeleted,
      message:
        "Your LifePilot data has been deleted. If you were signed in through Clerk, that account was removed too.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
