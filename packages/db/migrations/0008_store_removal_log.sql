CREATE TABLE "private"."sonar_store_removal_log" (
	"storeId" uuid NOT NULL,
	"storeFqdn" text NOT NULL,
	"organization" uuid NOT NULL,
	"actor" uuid NOT NULL,
	"removedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "private"."sonar_store_removal_log" ENABLE ROW LEVEL SECURITY;
