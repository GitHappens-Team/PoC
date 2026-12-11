import "server-only";

import { cache } from "react";

import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

/** The current session, read from the database once per request. */
export const getSonarUser = cache(async () => {
  const client = await createClient();

  const user = (await client.auth.getUser()).data.user;
  const claims = (await client.auth.getClaims()).data?.claims;

  if (!user || !claims) return null;

  return {
    internal: {
      user,
      claims,
    },
  };
});

/** Redirects to sign-in (coming back to `returnTo`) when there's no session. */
export async function requireSonarSession(returnTo?: string) {
  const session = await getSonarUser();

  if (!session)
    redirect(`/sign-in?redirectTo=${encodeURIComponent(returnTo ?? "/panel")}`);
  return session;
}
