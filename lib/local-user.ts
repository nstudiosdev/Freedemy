import "server-only";

import { AUTH_ENABLED } from "@/lib/features";
import { ensureStarterCourses } from "@/lib/db/seed";
import { adminDb } from "@/lib/storage";

/**
 * The account every request resolves to while `AUTH_ENABLED` is false: one
 * fixed row, created on first use and seeded with the demo courses at the
 * same moment a signup would have seeded them. Deleting a seeded course does
 * not bring it back — the seed only runs when the row is first inserted.
 *
 * The id is a plain string with no dots because `signSession` treats the part
 * before the first dot as the user id (see lib/auth/crypto.ts).
 */
export const LOCAL_USER_ID = "local-user";
export const LOCAL_USER_NAME = "Local";

let local: Promise<string> | null = null;

/** Resolved local user id, ensured once per process. */
export function localUserId(): Promise<string> {
  if (AUTH_ENABLED) throw new Error("localUserId() called while AUTH_ENABLED is true");
  if (!local) {
    local = ensureLocalUser().catch((error) => {
      local = null; // a failed boot must not stay cached for the process lifetime
      throw error;
    });
  }
  return local;
}

async function ensureLocalUser(): Promise<string> {
  const db = await adminDb();

  const { data: existing } = await db
    .from("users")
    .select("id")
    .eq("id", LOCAL_USER_ID)
    .maybeSingle();
  if (existing) return existing.id;

  const { data: created, error } = await db
    .from("users")
    .insert({
      id: LOCAL_USER_ID,
      display_name: LOCAL_USER_NAME,
      password_hash: "auth-disabled",
      security_question: "auth-disabled",
      security_answer_hash: "auth-disabled",
    })
    .select("id")
    .single();

  if (error && error.code !== "23505") {
    throw new Error(`[local-user] could not create the local account: ${error.message}`);
  }
  const id = (created?.id as string | undefined) ?? LOCAL_USER_ID;

  try {
    await ensureStarterCourses(db, id);
  } catch (error) {
    console.error("[local-user] starter courses failed", error);
  }

  return id;
}
