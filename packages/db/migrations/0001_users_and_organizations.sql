CREATE TABLE "sonar_organization" (
	"organization_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator" uuid,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sonar_user" (
	"id" uuid PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sonar_organization" ADD CONSTRAINT "sonar_organization_creator_sonar_user_id_fk" FOREIGN KEY ("creator") REFERENCES "public"."sonar_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sonar_user" ADD CONSTRAINT "sonar_user_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;