import * as pg from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "drizzle-orm/supabase";
import { store } from "./store";

export const scanStatus = pg.pgEnum("sonar_scan_status", [
  "running",
  "succeeded",
  "failed",
]);

// Written only by the scan workflow (plain `db`): users can read, never write.
export const scan = pg.pgTable(
  "sonar_scan",
  {
    scan_id: pg.uuid().primaryKey().defaultRandom(),
    store: pg
      .uuid()
      .notNull()
      .references(() => store.storeId, { onDelete: "cascade" }),
    /** The workflow run doing the scan. */
    run_id: pg.text(),
    status: scanStatus().notNull().default("running"),
    started_at: pg.timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** NULL while running. */
    concluded_at: pg.timestamp({ withTimezone: true }),
  },
  (table) => [
    pg.index("sonar_scan_store_started_at_idx").on(
      table.store,
      table.started_at.desc(),
    ),
    pg.pgPolicy("sonar_scan_select_member", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (
        select 1 from public.sonar_store_authorization sa
        where sa.store = ${table.store}
          and public.sonar_org_role(sa.organization) is not null
      )`,
    }),
  ],
);

// One row per store entity found by a scan.
export const scanNode = pg.pgTable(
  "sonar_scan_node",
  {
    scan: pg
      .uuid()
      .notNull()
      .references(() => scan.scan_id, { onDelete: "cascade" }),
    /** Shopify GID, or an id built from the parent's GID: the same entity has the same id in every scan. */
    node_id: pg.text().notNull(),
    kind: pg.text().notNull(),
    content: pg.jsonb().notNull(),
  },
  (table) => [
    pg.primaryKey({ columns: [table.scan, table.node_id] }),
    // sonar_scan's own policy applies inside the subquery: visible scan -> visible nodes.
    pg.pgPolicy("sonar_scan_node_select_member", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (
        select 1 from public.sonar_scan s where s.scan_id = ${table.scan}
      )`,
    }),
  ],
);

// Directed relationship between nodes found by the same scan.
// source_node_id depends on target_node_id.
export const scanEdge = pg.pgTable(
  "sonar_scan_edge",
  {
    scan: pg
      .uuid()
      .notNull()
      .references(() => scan.scan_id, { onDelete: "cascade" }),
    sourceNodeId: pg.text("source_node_id").notNull(),
    targetNodeId: pg.text("target_node_id").notNull(),
  },
  (table) => [
    pg.primaryKey({
      columns: [table.scan, table.sourceNodeId, table.targetNodeId],
    }),
    pg.pgPolicy("sonar_scan_edge_select_member", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (
        select 1 from public.sonar_scan s where s.scan_id = ${table.scan}
      )`,
    }),
  ],
);
