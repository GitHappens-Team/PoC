import * as pg from "drizzle-orm/pg-core";
import { store } from "./store";

// Not exposed through Supabase's Data API, and anon/authenticated get no grants on it
// (see migrations/0007_private_schema_grants.sql): only trusted server code reads it.
export const privateSchema = pg.pgSchema("private");

// Shopify tokens, encrypted with @repo/crypto: the columns hold envelopes, never plaintext.
// RLS is on with no policies, so even a misplaced grant would return no rows.
export const storeCredential = privateSchema
  .table("sonar_store_credential", {
    store: pg
      .uuid()
      .primaryKey()
      .references(() => store.storeId, { onDelete: "cascade" }),
    accessToken: pg.text().notNull(),
    /** NULL for non-expiring tokens. */
    accessTokenExpiresAt: pg.timestamp({ withTimezone: true }),
    /** NULL for non-expiring tokens. */
    refreshToken: pg.text(),
    refreshTokenExpiresAt: pg.timestamp({ withTimezone: true }),
    scopes: pg.text().notNull(),
    updatedAt: pg.timestamp({ withTimezone: true }).notNull().defaultNow(),
  })
  .enableRLS();
