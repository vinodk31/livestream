CREATE TYPE "public"."rsvp_response" AS ENUM('yes', 'maybe', 'no');--> statement-breakpoint
ALTER TABLE "stream_invites" ADD COLUMN "rsvp" "rsvp_response";--> statement-breakpoint
ALTER TABLE "stream_invites" ADD COLUMN "rsvp_party_size" integer;--> statement-breakpoint
ALTER TABLE "stream_invites" ADD COLUMN "rsvp_note" varchar(500);--> statement-breakpoint
ALTER TABLE "stream_invites" ADD COLUMN "rsvp_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "invite_theme" varchar(24) DEFAULT 'classic' NOT NULL;--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "invite_message" text;--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "rsvp_enabled" boolean DEFAULT true NOT NULL;