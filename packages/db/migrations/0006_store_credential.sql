CREATE SCHEMA "private";
--> statement-breakpoint
CREATE TABLE "private"."sonar_store_credential" (
	"store" uuid PRIMARY KEY NOT NULL,
	"accessToken" text NOT NULL,
	"accessTokenExpiresAt" timestamp with time zone,
	"refreshToken" text,
	"refreshTokenExpiresAt" timestamp with time zone,
	"scopes" text NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "private"."sonar_store_credential" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "private"."sonar_store_credential" ADD CONSTRAINT "sonar_store_credential_store_sonar_store_storeId_fk" FOREIGN KEY ("store") REFERENCES "public"."sonar_store"("storeId") ON DELETE cascade ON UPDATE no action;