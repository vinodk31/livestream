CREATE TYPE "public"."invite_attendance" AS ENUM('online', 'in_person');--> statement-breakpoint
ALTER TABLE "stream_invites" ADD COLUMN "attendance" "invite_attendance" DEFAULT 'online' NOT NULL;--> statement-breakpoint
ALTER TABLE "streams" ADD COLUMN "venue" varchar(300);