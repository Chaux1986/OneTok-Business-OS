ALTER TABLE "leads" ALTER COLUMN "value" SET DATA TYPE numeric(19, 4);--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "value" SET DEFAULT '0';--> statement-breakpoint
ALTER TABLE "approval_request_actions" ALTER COLUMN "actioned_by" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "approval_requests" ALTER COLUMN "requested_by" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "purchase_requests" ALTER COLUMN "requested_by" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_counts" ALTER COLUMN "counted_by" DROP NOT NULL;