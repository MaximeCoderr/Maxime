import { requireUser, getOrCreateProfile } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { handleApiError, jsonError, jsonNoStore, readJson } from "@/lib/api/response";
import { profileSchema } from "@/lib/validation";
import { eq } from "drizzle-orm";
import type { UserProfileData } from "@/types/chat";

export const runtime = "nodejs";

function serialize(row: Awaited<ReturnType<typeof getOrCreateProfile>>): UserProfileData {
  return {
    displayName: row.displayName,
    language: row.language as UserProfileData["language"],
    skillLevel: row.skillLevel as UserProfileData["skillLevel"],
    diet: row.diet,
    fitnessLevel: row.fitnessLevel as UserProfileData["fitnessLevel"],
    goals: row.goals,
    customInstructions: row.customInstructions,
    theme: row.theme as UserProfileData["theme"],
    voiceEnabled: row.voiceEnabled,
    onboardingComplete: row.onboardingComplete,
  };
}

export async function GET() {
  try {
    const user = await requireUser();
    const profile = await getOrCreateProfile(user.id);
    return jsonNoStore({
      profile: serialize(profile),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        imageUrl: user.imageUrl,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const payload = await readJson(request);
    const parsed = profileSchema.safeParse(payload);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }
    if (Object.keys(parsed.data).length === 0) {
      return jsonError("Nothing to update.", 400, "empty_update");
    }

    await getOrCreateProfile(user.id);
    const db = await getDb();
    const [updated] = await db
      .update(profiles)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(profiles.userId, user.id))
      .returning();

    return jsonNoStore({ profile: serialize(updated) });
  } catch (error) {
    return handleApiError(error);
  }
}
