ALTER TABLE "pay_runs" ADD COLUMN "voided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pay_runs" ADD COLUMN "voided_by" uuid;--> statement-breakpoint
ALTER TABLE "pay_runs" ADD COLUMN "void_reason" text;--> statement-breakpoint
ALTER TABLE "pay_slips" ADD COLUMN "voided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pay_slips" ADD COLUMN "voided_by" uuid;--> statement-breakpoint
ALTER TABLE "pay_slips" ADD COLUMN "void_reason" text;--> statement-breakpoint
ALTER TABLE "pay_runs" ADD CONSTRAINT "pay_runs_voided_by_users_id_fk" FOREIGN KEY ("voided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pay_slips" ADD CONSTRAINT "pay_slips_voided_by_users_id_fk" FOREIGN KEY ("voided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;