-- The private schema holds secrets (encrypted Shopify tokens): only the server's own
-- connection may read it. It isn't in the Data API's exposed schemas, and here we make sure
-- the API roles have no way in even if a grant is added by mistake on a table.
-- drizzle-kit doesn't track grants: this file is their only definition.
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;
