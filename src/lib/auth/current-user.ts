import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { profiles, users, type ProfileRow, type UserRow } from "@/lib/db/schema";

export class UnauthorizedError extends Error {
  constructor() {
    super("You need to sign in to continue.");
    this.name = "UnauthorizedError";
  }
}

export const isClerkConfigured =
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

export async function getSessionUser(): Promise<UserRow | null> {
  // Without Clerk keys the middleware is disabled, so auth() would throw.
  if (!isClerkConfigured) return null;

  const { userId } = await auth();
  if (!userId) return null;

  const db = await getDb();
  const existing = await db.select().from(users).where(eq(users.clerkId, userId)).limit(1);
  if (existing[0]) {
    return existing[0];
  }

  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    null;
  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    clerkUser.username ||
    email?.split("@")[0] ||
    null;

  const [created] = await db
    .insert(users)
    .values({
      clerkId: userId,
      email,
      name,
      imageUrl: clerkUser.imageUrl || null,
    })
    .onConflictDoUpdate({
      target: users.clerkId,
      set: {
        email,
        name,
        imageUrl: clerkUser.imageUrl || null,
        updatedAt: new Date(),
      },
    })
    .returning();

  await db.insert(profiles).values({ userId: created.id }).onConflictDoNothing();
  return created;
}

export async function requireUser(): Promise<UserRow> {
  const user = await getSessionUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export async function getOrCreateProfile(userId: string): Promise<ProfileRow> {
  const db = await getDb();
  const existing = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (existing[0]) return existing[0];

  const [created] = await db.insert(profiles).values({ userId }).onConflictDoNothing().returning();
  if (created) return created;

  const [fallback] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return fallback;
}

export async function getCurrentUserWithProfile(): Promise<{
  user: UserRow;
  profile: ProfileRow;
} | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const profile = await getOrCreateProfile(user.id);
  return { user, profile };
}
