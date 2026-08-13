ALTER TABLE "account_balances" ADD CONSTRAINT "account_balances_non_negative" CHECK ("account_balances"."opening_debit"::numeric >= 0
        AND "account_balances"."opening_credit"::numeric >= 0
        AND "account_balances"."period_debit"::numeric >= 0
        AND "account_balances"."period_credit"::numeric >= 0
        AND "account_balances"."closing_debit"::numeric >= 0
        AND "account_balances"."closing_credit"::numeric >= 0);