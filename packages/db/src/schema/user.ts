import * as pg from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authUsers, authenticatedRole, authUid } from "drizzle-orm/supabase";

export const user = pg.pgTable(
  "sonar_user",
  {
    // Kept in sync by the pg trigger, this way the app and auth are separated and there's no app->auth pull.
    id: pg
      .uuid()
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
  },
  (table) => [
    // Rows are created and deleted by the auth trigger and cascade, never by users.
    pg.pgPolicy("sonar_user_select_self", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.id} = ${authUid}`,
    }),
  ],
);
