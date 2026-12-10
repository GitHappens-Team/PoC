CREATE TYPE "public"."sonar_user_org_role" AS ENUM('Admin', 'Manager', 'Base');--> statement-breakpoint
CREATE TABLE "sonar_organization_authorization" (
	"organization" uuid NOT NULL,
	"user" uuid NOT NULL,
	"role" "sonar_user_org_role" DEFAULT 'Base' NOT NULL,
	CONSTRAINT "sonar_organization_authorization_user_organization_pk" PRIMARY KEY("user","organization")
);
--> statement-breakpoint
CREATE TABLE "sonar_store" (
	"storeId" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"storeFqdn" text NOT NULL,
	CONSTRAINT "sonar_store_fqdn_uniqueness" UNIQUE("storeFqdn")
);
--> statement-breakpoint
CREATE TABLE "sonar_store_authorization" (
	"organization" uuid NOT NULL,
	"store" uuid NOT NULL,
	CONSTRAINT "sonar_store_authorization_organization_store_pk" PRIMARY KEY("organization","store")
);
--> statement-breakpoint
ALTER TABLE "sonar_organization" DROP CONSTRAINT "sonar_organization_creator_sonar_user_id_fk";
--> statement-breakpoint
ALTER TABLE "sonar_organization_authorization" ADD CONSTRAINT "sonar_organization_authorization_organization_sonar_organization_organization_id_fk" FOREIGN KEY ("organization") REFERENCES "public"."sonar_organization"("organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sonar_organization_authorization" ADD CONSTRAINT "sonar_organization_authorization_user_sonar_user_id_fk" FOREIGN KEY ("user") REFERENCES "public"."sonar_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sonar_store_authorization" ADD CONSTRAINT "sonar_store_authorization_organization_sonar_organization_organization_id_fk" FOREIGN KEY ("organization") REFERENCES "public"."sonar_organization"("organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sonar_store_authorization" ADD CONSTRAINT "sonar_store_authorization_store_sonar_store_storeId_fk" FOREIGN KEY ("store") REFERENCES "public"."sonar_store"("storeId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sonar_organization" DROP COLUMN "creator";