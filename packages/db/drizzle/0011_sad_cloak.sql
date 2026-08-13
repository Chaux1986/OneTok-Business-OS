-- Clean up orphaned references before adding FK constraints so the
-- migration applies cleanly on databases with existing data drift.
UPDATE "deals" SET "account_id" = NULL WHERE "account_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "crm_accounts" WHERE "crm_accounts"."id" = "deals"."account_id");--> statement-breakpoint
UPDATE "accounts" SET "parent_id" = NULL WHERE "parent_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "accounts" AS "a" WHERE "a"."id" = "accounts"."parent_id");--> statement-breakpoint
UPDATE "journal_entries" SET "reversing_entry_id" = NULL WHERE "reversing_entry_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "journal_entries" AS "j" WHERE "j"."id" = "journal_entries"."reversing_entry_id");--> statement-breakpoint
UPDATE "invoices" SET "journal_entry_id" = NULL WHERE "journal_entry_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "journal_entries" WHERE "journal_entries"."id" = "invoices"."journal_entry_id");--> statement-breakpoint
UPDATE "sales_orders" SET "invoice_id" = NULL WHERE "invoice_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "invoices" WHERE "invoices"."id" = "sales_orders"."invoice_id");--> statement-breakpoint
UPDATE "bills" SET "journal_entry_id" = NULL WHERE "journal_entry_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "journal_entries" WHERE "journal_entries"."id" = "bills"."journal_entry_id");--> statement-breakpoint
UPDATE "purchase_orders" SET "bill_id" = NULL WHERE "bill_id" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "bills" WHERE "bills"."id" = "purchase_orders"."bill_id");--> statement-breakpoint
DELETE FROM "stock_movements" WHERE NOT EXISTS (SELECT 1 FROM "users" WHERE "users"."id" = "stock_movements"."created_by");--> statement-breakpoint
DROP INDEX "customers_company_code_idx";--> statement-breakpoint
DROP INDEX "suppliers_company_code_idx";--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_account_id_crm_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."crm_accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_parent_id_accounts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_reversing_entry_id_journal_entries_id_fk" FOREIGN KEY ("reversing_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "customers_company_code_unique" ON "customers" USING btree ("company_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "suppliers_company_code_unique" ON "suppliers" USING btree ("company_id","code");--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_type_check" CHECK ("accounts"."type" IN (
        'asset', 'liability', 'equity', 'income',
        'expense', 'cogs', 'other_income', 'other_expense'
      ));--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_status_check" CHECK ("journal_entries"."status" IN ('draft', 'posted', 'voided'));--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_status_check" CHECK ("invoices"."status" IN ('draft', 'posted', 'paid', 'overdue', 'voided'));--> statement-breakpoint
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_status_check" CHECK ("sales_orders"."status" IN ('draft', 'confirmed', 'cancelled'));--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_status_check" CHECK ("bills"."status" IN ('draft', 'posted', 'paid', 'voided'));--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_status_check" CHECK ("purchase_orders"."status" IN ('draft', 'confirmed', 'cancelled'));--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_type_check" CHECK ("stock_movements"."type" IN ('in', 'out', 'adjustment', 'transfer'));--> statement-breakpoint
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_status_check" CHECK ("stock_counts"."status" IN ('draft', 'completed'));--> statement-breakpoint
ALTER TABLE "project_milestones" ADD CONSTRAINT "project_milestones_status_check" CHECK ("project_milestones"."status" IN ('pending', 'in_progress', 'completed'));