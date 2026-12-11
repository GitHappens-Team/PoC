// Dev seed: a test organization with every existing user as its Admin.
// Safe to run repeatedly. Run from the project root with `pnpm db:seed`.
// Connects as the database owner, so RLS doesn't apply here.
import { sql } from "drizzle-orm";
import { createDb } from "./index";
import { organization, organizationAuthorization, user } from "./schema";

// Same env file and fallback as drizzle.config.ts (pnpm runs this from packages/db).
try {
  process.loadEnvFile("../../apps/web/.env.local");
} catch {
  // No env file yet; fall back to the local Supabase default below.
}

const url =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

// Fixed id so reruns update the same organization instead of creating new ones.
const TEST_ORG_ID = "00000000-0000-4000-8000-000000000001";
const TEST_ORG_NAME = "Test Organization";

const db = createDb(url);

try {
  await db.transaction(async (tx) => {
    await tx
      .insert(organization)
      .values({ organization_id: TEST_ORG_ID, name: TEST_ORG_NAME })
      .onConflictDoUpdate({
        target: organization.organization_id,
        set: { name: TEST_ORG_NAME },
      });

    // sonar_user mirrors auth.users (via the on_auth_user_created trigger),
    // so this covers everyone who has signed up.
    const users = await tx.select({ id: user.id }).from(user);

    if (users.length > 0) {
      await tx
        .insert(organizationAuthorization)
        .values(
          users.map((u) => ({
            organization: TEST_ORG_ID,
            user: u.id,
            role: "Admin" as const,
          })),
        )
        .onConflictDoUpdate({
          target: [organizationAuthorization.user, organizationAuthorization.organization],
          set: { role: sql`excluded.role` },
        });
    }

    console.log(
      `Seeded "${TEST_ORG_NAME}" (${TEST_ORG_ID}) with ${users.length} Admin member(s).`,
    );
    if (users.length === 0) {
      console.log("No users yet: sign up, then run `pnpm db:seed` again.");
    }
  });
} finally {
  await db.$client.end();
}
