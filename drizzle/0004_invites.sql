CREATE TYPE "public"."member_role" AS ENUM('cohost');--> statement-breakpoint
ALTER TYPE "public"."stream_privacy" ADD VALUE 'invite';--> statement-breakpoint
CREATE TABLE "account_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inviter_id" uuid NOT NULL,
	"email" varchar(320) NOT NULL,
	"accepted_user_id" uuid,
	"email_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stream_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stream_id" uuid NOT NULL,
	"token" varchar(48) NOT NULL,
	"name" varchar(100),
	"email" varchar(320),
	"emailed_at" timestamp with time zone,
	"email_error" text,
	"notified_live_at" timestamp with time zone,
	"first_opened_at" timestamp with time zone,
	"last_opened_at" timestamp with time zone,
	"open_count" integer DEFAULT 0 NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stream_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stream_id" uuid NOT NULL,
	"email" varchar(320) NOT NULL,
	"user_id" uuid,
	"role" "member_role" DEFAULT 'cohost' NOT NULL,
	"token" varchar(48) NOT NULL,
	"invited_by_id" uuid,
	"accepted_at" timestamp with time zone,
	"email_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "scheduled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "scheduled_duration_min" integer;--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "scheduled_tz" varchar(64);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "referral_code" varchar(16);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "invited_by_id" uuid;--> statement-breakpoint
ALTER TABLE "viewer_stats" ADD COLUMN "invite_id" uuid;--> statement-breakpoint
ALTER TABLE "account_invites" ADD CONSTRAINT "account_invites_inviter_id_users_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_invites" ADD CONSTRAINT "account_invites_accepted_user_id_users_id_fk" FOREIGN KEY ("accepted_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stream_invites" ADD CONSTRAINT "stream_invites_stream_id_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."streams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stream_members" ADD CONSTRAINT "stream_members_stream_id_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."streams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stream_members" ADD CONSTRAINT "stream_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stream_members" ADD CONSTRAINT "stream_members_invited_by_id_users_id_fk" FOREIGN KEY ("invited_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_invites_inviter_email_idx" ON "account_invites" USING btree ("inviter_id",lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "stream_invites_token_idx" ON "stream_invites" USING btree ("token");--> statement-breakpoint
CREATE INDEX "stream_invites_stream_idx" ON "stream_invites" USING btree ("stream_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "stream_invites_stream_email_idx" ON "stream_invites" USING btree ("stream_id",lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "stream_members_token_idx" ON "stream_members" USING btree ("token");--> statement-breakpoint
CREATE UNIQUE INDEX "stream_members_stream_email_idx" ON "stream_members" USING btree ("stream_id",lower("email"));--> statement-breakpoint
CREATE INDEX "stream_members_user_idx" ON "stream_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_referral_code_idx" ON "users" USING btree ("referral_code");