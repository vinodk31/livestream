ALTER TABLE "users" ALTER COLUMN "plan" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DEFAULT 'free'::text;--> statement-breakpoint
UPDATE "users" SET "plan" = 'plus' WHERE "plan" = 'pro';--> statement-breakpoint
DROP TYPE "public"."user_plan";--> statement-breakpoint
CREATE TYPE "public"."user_plan" AS ENUM('free', 'basic', 'plus');--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DEFAULT 'free'::"public"."user_plan";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DATA TYPE "public"."user_plan" USING "plan"::"public"."user_plan";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "plan_expires_at" timestamp with time zone;