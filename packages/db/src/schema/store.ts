import * as pg from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "drizzle-orm/supabase";
import { organization } from "./organization";
import { isOrgMember } from "./rls";

// Read-only for users: connecting and disconnecting stores happens in trusted
// server code (plain `db`), alongside the Shopify credentials.
export const store = pg.pgTable(
  "sonar_store",
  {
    storeId: pg.uuid().primaryKey().defaultRandom(),
    storeFqdn: pg.text().notNull().unique("sonar_store_fqdn_uniqueness"),
  },
  (table) => [
    pg.pgPolicy("sonar_store_select_member", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (
        select 1 from public.sonar_store_authorization sa
        where sa.store = ${table.storeId}
          and public.sonar_org_role(sa.organization) is not null
      )`,
    }),
  ],
);

export const storeAuthorization = pg.pgTable(
  "sonar_store_authorization",
  {
    organization: pg
      .uuid()
      .notNull()
      .references(() => organization.organization_id, { onDelete: "cascade" }),
    store: pg
      .uuid()
      .notNull()
      .references(() => store.storeId, { onDelete: "cascade" }),
  },
  (table) => [
    pg.primaryKey({ columns: [table.organization, table.store] }),
    pg.pgPolicy("sonar_store_authorization_select_member", {
      for: "select",
      to: authenticatedRole,
      using: isOrgMember(table.organization),
    }),
  ],
);
