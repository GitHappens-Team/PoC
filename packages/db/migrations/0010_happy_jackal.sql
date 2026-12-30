CREATE TABLE "sonar_scan_edge" (
	"scan" uuid NOT NULL,
	"source_node_id" text NOT NULL,
	"target_node_id" text NOT NULL,
	CONSTRAINT "sonar_scan_edge_scan_source_node_id_target_node_id_pk" PRIMARY KEY("scan","source_node_id","target_node_id")
);
--> statement-breakpoint
ALTER TABLE "sonar_scan_edge" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sonar_scan_edge" ADD CONSTRAINT "sonar_scan_edge_scan_sonar_scan_scan_id_fk" FOREIGN KEY ("scan") REFERENCES "public"."sonar_scan"("scan_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "sonar_scan_edge_select_member" ON "sonar_scan_edge" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from public.sonar_scan s where s.scan_id = "sonar_scan_edge"."scan"
      ));