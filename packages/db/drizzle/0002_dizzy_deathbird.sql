CREATE TABLE "quote_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"description" varchar(500) NOT NULL,
	"quantity" numeric(19, 4) DEFAULT '1' NOT NULL,
	"unit_price" numeric(19, 4) DEFAULT '0' NOT NULL,
	"discount" numeric(19, 4) DEFAULT '0' NOT NULL,
	"tax_rate" numeric(5, 2) DEFAULT '10' NOT NULL,
	"subtotal" numeric(19, 4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(19, 4) DEFAULT '0' NOT NULL,
	"total" numeric(19, 4) DEFAULT '0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "exchange_rates_currency_idx";--> statement-breakpoint
ALTER TABLE "asset_categories" ALTER COLUMN "useful_life_months" SET DATA TYPE numeric(5, 0) USING NULLIF("useful_life_months", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_disposals" ALTER COLUMN "proceeds" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "asset_disposals" ALTER COLUMN "proceeds" SET DATA TYPE numeric(19, 4) USING NULLIF("proceeds", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_disposals" ALTER COLUMN "proceeds" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "asset_disposals" ALTER COLUMN "cost" SET DATA TYPE numeric(19, 4) USING NULLIF("cost", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_disposals" ALTER COLUMN "gain_loss" SET DATA TYPE numeric(19, 4) USING NULLIF("gain_loss", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_maintenance" ALTER COLUMN "cost" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "asset_maintenance" ALTER COLUMN "cost" SET DATA TYPE numeric(19, 4) USING NULLIF("cost", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_maintenance" ALTER COLUMN "cost" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "asset_valuations" ALTER COLUMN "previous_value" SET DATA TYPE numeric(19, 4) USING NULLIF("previous_value", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_valuations" ALTER COLUMN "new_value" SET DATA TYPE numeric(19, 4) USING NULLIF("new_value", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_valuations" ALTER COLUMN "change_amount" SET DATA TYPE numeric(19, 4) USING NULLIF("change_amount", '')::numeric;--> statement-breakpoint
ALTER TABLE "asset_valuations" ALTER COLUMN "change_percent" SET DATA TYPE numeric(19, 4) USING NULLIF("change_percent", '')::numeric;--> statement-breakpoint
ALTER TABLE "stock_counts" ADD COLUMN "branch_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_lines" ADD CONSTRAINT "quote_lines_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quote_lines_quote_idx" ON "quote_lines" USING btree ("quote_id");--> statement-breakpoint
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ds_asset_period_unique" ON "depreciation_schedules" USING btree ("asset_id","period_date");--> statement-breakpoint
CREATE UNIQUE INDEX "exchange_rates_company_pair_unique" ON "exchange_rates" USING btree ("company_id","from_currency","to_currency");--> statement-breakpoint
CREATE UNIQUE INDEX "rfq_responses_rfq_supplier_idx" ON "rfq_responses" USING btree ("rfq_id","supplier_id");--> statement-breakpoint
CREATE INDEX "stock_counts_branch_idx" ON "stock_counts" USING btree ("branch_id");