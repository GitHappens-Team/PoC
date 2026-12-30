CREATE TYPE "public"."sonar_scan_status" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TABLE "sonar_scan" (
	"scan_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store" uuid NOT NULL,
	"run_id" text,
	"status" "sonar_scan_status" DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"concluded_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "sonar_scan" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sonar_scan_node" (
	"scan" uuid NOT NULL,
	"node_id" text NOT NULL,
	"kind" text NOT NULL,
	"content" jsonb NOT NULL,
	CONSTRAINT "sonar_scan_node_scan_node_id_pk" PRIMARY KEY("scan","node_id")
);
--> statement-breakpoint
ALTER TABLE "sonar_scan_node" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sonar_scan" ADD CONSTRAINT "sonar_scan_store_sonar_store_storeId_fk" FOREIGN KEY ("store") REFERENCES "public"."sonar_store"("storeId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sonar_scan_node" ADD CONSTRAINT "sonar_scan_node_scan_sonar_scan_scan_id_fk" FOREIGN KEY ("scan") REFERENCES "public"."sonar_scan"("scan_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sonar_scan_store_started_at_idx" ON "sonar_scan" USING btree ("store","started_at" DESC NULLS LAST);--> statement-breakpoint
CREATE POLICY "sonar_scan_select_member" ON "sonar_scan" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from public.sonar_store_authorization sa
        where sa.store = "sonar_scan"."store"
          and public.sonar_org_role(sa.organization) is not null
      ));--> statement-breakpoint
CREATE POLICY "sonar_scan_node_select_member" ON "sonar_scan_node" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from public.sonar_scan s where s.scan_id = "sonar_scan_node"."scan"
      ));